from datetime import date, timedelta
import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Subscription
from app.schemas import (
    PaginatedSubscriptionsResponse,
    SubscriptionCreate,
    SubscriptionResponse,
    SubscriptionUpdate,
)
from app.services.calculations import calculate_next_renewal_date
from app.services.helpers import log_activity, serialize_subscription

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])


@router.post("", response_model=SubscriptionResponse, status_code=status.HTTP_201_CREATED)
def create_subscription(payload: SubscriptionCreate, db: Session = Depends(get_db)):
    sub = Subscription(
        subscription_name=payload.subscription_name,
        service_provider=payload.service_provider,
        category=payload.category,
        subscription_cost=payload.subscription_cost,
        billing_cycle=payload.billing_cycle,
        start_date=payload.start_date,
        next_renewal_date=payload.next_renewal_date,
        total_licenses=payload.total_licenses,
        used_licenses=payload.used_licenses,
        status=payload.status,
        auto_renewal=payload.auto_renewal,
        notes=payload.notes,
    )
    db.add(sub)
    db.flush()
    log_activity(
        db,
        entity_type="subscription",
        entity_id=sub.id,
        action="CREATED",
        description=f"Added subscription {sub.subscription_name} ({sub.billing_cycle})",
    )
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)


@router.get("", response_model=PaginatedSubscriptionsResponse)
def list_subscriptions(
    search: Optional[str] = Query(None, description="Search by subscription name or service provider"),
    category: Optional[str] = Query(None),
    billing_cycle: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    low_utilization: Optional[bool] = Query(None, description="Filter subscriptions with < 50% license utilization"),
    renewing_within_days: Optional[int] = Query(None, ge=1, le=365),
    renewal_status: Optional[str] = Query(
        None,
        pattern="^(expiring_7|expiring_15|expiring_30|expired|ok)$",
        description="Filter by renewal alert window",
    ),
    sort_by: str = Query(
        "next_renewal_date",
        pattern="^(subscription_name|service_provider|category|subscription_cost|billing_cycle|next_renewal_date|status|created_at)$",
    ),
    sort_order: str = Query("asc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Subscription)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Subscription.subscription_name.ilike(term),
                Subscription.service_provider.ilike(term),
            )
        )
    if category:
        query = query.filter(Subscription.category == category)
    if billing_cycle:
        query = query.filter(Subscription.billing_cycle == billing_cycle)
    if status_filter:
        query = query.filter(Subscription.status == status_filter)
    if renewing_within_days is not None:
        today = date.today()
        query = query.filter(
            Subscription.status == "Active",
            Subscription.next_renewal_date >= today,
            Subscription.next_renewal_date <= today + timedelta(days=renewing_within_days),
        )

    sort_col = getattr(Subscription, sort_by)
    order_fn = asc if sort_order == "asc" else desc
    all_rows = query.order_by(order_fn(sort_col)).all()

    serialized = [serialize_subscription(s) for s in all_rows]
    if low_utilization is True:
        serialized = [s for s in serialized if s.low_utilization]
    elif low_utilization is False:
        serialized = [s for s in serialized if not s.low_utilization]

    if renewal_status == "expiring_7":
        serialized = [s for s in serialized if s.status == "Active" and 0 <= s.days_remaining <= 7]
    elif renewal_status == "expiring_15":
        serialized = [s for s in serialized if s.status == "Active" and 0 <= s.days_remaining <= 15]
    elif renewal_status == "expiring_30":
        serialized = [s for s in serialized if s.status == "Active" and 0 <= s.days_remaining <= 30]
    elif renewal_status == "expired":
        serialized = [s for s in serialized if s.renewal_alert_level == "expired"]
    elif renewal_status == "ok":
        serialized = [s for s in serialized if s.renewal_alert_level == "ok"]

    total = len(serialized)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated = serialized[start_idx:end_idx]
    total_pages = max(1, math.ceil(total / page_size))

    return PaginatedSubscriptionsResponse(
        items=paginated,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{sub_pk}", response_model=SubscriptionResponse)
def get_subscription(sub_pk: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == sub_pk).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")
    return serialize_subscription(sub)


@router.patch("/{sub_pk}", response_model=SubscriptionResponse)
def update_subscription(sub_pk: int, payload: SubscriptionUpdate, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == sub_pk).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")

    update_data = payload.model_dump(exclude_unset=True)

    new_start = update_data.get("start_date", sub.start_date)
    new_renewal = update_data.get("next_renewal_date", sub.next_renewal_date)
    if new_renewal < new_start:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Next renewal date cannot precede start date.",
        )

    new_total = update_data.get("total_licenses", sub.total_licenses)
    new_used = update_data.get("used_licenses", sub.used_licenses)
    if new_used > new_total:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Used licenses cannot exceed total licenses.",
        )

    for field, value in update_data.items():
        setattr(sub, field, value)

    log_activity(
        db,
        entity_type="subscription",
        entity_id=sub.id,
        action="UPDATED",
        description=f"Updated subscription {sub.subscription_name}",
    )
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)


@router.post("/{sub_pk}/renew", response_model=SubscriptionResponse)
def renew_subscription(sub_pk: int, db: Session = Depends(get_db)):
    sub = db.query(Subscription).filter(Subscription.id == sub_pk).first()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found.")

    if sub.status == "Cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot renew a cancelled subscription. Change its status to Active first.",
        )

    previous_date = sub.next_renewal_date
    sub.next_renewal_date = calculate_next_renewal_date(previous_date, sub.billing_cycle)
    sub.status = "Active"

    log_activity(
        db,
        entity_type="subscription",
        entity_id=sub.id,
        action="RENEWED",
        description=f"Renewed {sub.subscription_name} ({sub.billing_cycle}) from {previous_date} to {sub.next_renewal_date}",
    )
    db.commit()
    db.refresh(sub)
    return serialize_subscription(sub)
