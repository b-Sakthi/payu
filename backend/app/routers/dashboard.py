from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import ActivityLog, Asset, Subscription
from app.schemas import (
    ActivityLogResponse,
    CategoryExpenseItem,
    DashboardExpensesResponse,
    DashboardSummaryResponse,
    DistributionItem,
    LicenseUtilizationItem,
    UpcomingRenewalsResponse,
)
from app.services.calculations import (
    calculate_annual_equivalent,
    calculate_license_utilization,
    calculate_monthly_equivalent,
    calculate_monthly_unused_license_cost,
    calculate_unused_licenses,
    round_currency,
)
from app.services.helpers import serialize_asset, serialize_subscription

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db)):
    today = date.today()
    thirty_days = today + timedelta(days=30)

    assets = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .order_by(desc(Asset.created_at))
        .all()
    )
    subscriptions = db.query(Subscription).all()
    recent_logs = (
        db.query(ActivityLog)
        .order_by(desc(ActivityLog.created_at), desc(ActivityLog.id))
        .limit(8)
        .all()
    )

    total_assets = len(assets)
    assigned_assets = sum(1 for a in assets if a.status == "Assigned")
    available_assets = sum(1 for a in assets if a.status == "Available")
    assets_under_maintenance = sum(1 for a in assets if a.status == "Under Maintenance")
    retired_assets = sum(1 for a in assets if a.status == "Retired")
    total_asset_purchase_value = round_currency(
        sum((Decimal(a.purchase_price) for a in assets), Decimal("0.00"))
    )
    warranties_expiring_within_30_days = sum(
        1
        for a in assets
        if a.status != "Retired" and today <= a.warranty_expiry_date <= thirty_days
    )

    # Category and status distributions
    category_counts: dict[str, int] = defaultdict(int)
    status_counts: dict[str, int] = defaultdict(int)
    for a in assets:
        category_counts[a.category] += 1
        status_counts[a.status] += 1

    asset_distribution_by_category = [
        DistributionItem(name=k, count=v)
        for k, v in sorted(category_counts.items(), key=lambda x: x[1], reverse=True)
    ]
    asset_distribution_by_status = [
        DistributionItem(name=k, count=v)
        for k, v in status_counts.items()
    ]

    # Active subscriptions only for recurring expenses & license metrics
    active_subs = [s for s in subscriptions if s.status == "Active"]
    active_subscriptions = len(active_subs)

    monthly_subscription_expenses = round_currency(
        sum(
            (calculate_monthly_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs),
            Decimal("0.00"),
        )
    )
    annual_subscription_expenses = round_currency(
        sum(
            (calculate_annual_equivalent(s.subscription_cost, s.billing_cycle) for s in active_subs),
            Decimal("0.00"),
        )
    )
    renewals_within_30_days = sum(
        1 for s in active_subs if today <= s.next_renewal_date <= thirty_days
    )
    unused_software_licenses = sum(
        calculate_unused_licenses(s.used_licenses, s.total_licenses) for s in active_subs
    )
    estimated_monthly_unused_license_cost = round_currency(
        sum(
            (
                calculate_monthly_unused_license_cost(
                    s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
                )
                for s in active_subs
            ),
            Decimal("0.00"),
        )
    )

    return DashboardSummaryResponse(
        total_assets=total_assets,
        assigned_assets=assigned_assets,
        available_assets=available_assets,
        assets_under_maintenance=assets_under_maintenance,
        retired_assets=retired_assets,
        total_asset_purchase_value=total_asset_purchase_value,
        active_subscriptions=active_subscriptions,
        monthly_subscription_expenses=monthly_subscription_expenses,
        annual_subscription_expenses=annual_subscription_expenses,
        renewals_within_30_days=renewals_within_30_days,
        warranties_expiring_within_30_days=warranties_expiring_within_30_days,
        unused_software_licenses=unused_software_licenses,
        estimated_monthly_unused_license_cost=estimated_monthly_unused_license_cost,
        asset_distribution_by_category=asset_distribution_by_category,
        asset_distribution_by_status=asset_distribution_by_status,
        recently_added_assets=[serialize_asset(a) for a in assets[:5]],
        recent_activity=[ActivityLogResponse.model_validate(log) for log in recent_logs],
    )


@router.get("/expenses", response_model=DashboardExpensesResponse)
def get_dashboard_expenses(db: Session = Depends(get_db)):
    active_subs = db.query(Subscription).filter(Subscription.status == "Active").all()

    total_monthly = Decimal("0.00")
    total_annual = Decimal("0.00")
    total_unused = 0
    total_unused_cost = Decimal("0.00")
    low_util_count = 0

    cat_map: dict[str, dict] = defaultdict(
        lambda: {"monthly": Decimal("0.00"), "annual": Decimal("0.00"), "count": 0}
    )
    utilization_items: list[LicenseUtilizationItem] = []

    for sub in active_subs:
        monthly_eq = calculate_monthly_equivalent(sub.subscription_cost, sub.billing_cycle)
        annual_eq = calculate_annual_equivalent(sub.subscription_cost, sub.billing_cycle)
        unused = calculate_unused_licenses(sub.used_licenses, sub.total_licenses)
        util_pct = calculate_license_utilization(sub.used_licenses, sub.total_licenses)
        unused_cost = calculate_monthly_unused_license_cost(
            sub.subscription_cost, sub.billing_cycle, sub.used_licenses, sub.total_licenses
        )
        is_low = float(util_pct) < 50.0

        total_monthly += monthly_eq
        total_annual += annual_eq
        total_unused += unused
        total_unused_cost += unused_cost
        if is_low:
            low_util_count += 1

        cat_map[sub.category]["monthly"] += monthly_eq
        cat_map[sub.category]["annual"] += annual_eq
        cat_map[sub.category]["count"] += 1

        utilization_items.append(
            LicenseUtilizationItem(
                id=sub.id,
                subscription_name=sub.subscription_name,
                service_provider=sub.service_provider,
                total_licenses=sub.total_licenses,
                used_licenses=sub.used_licenses,
                unused_licenses=unused,
                utilization_pct=util_pct,
                low_utilization=is_low,
                monthly_unused_cost=unused_cost,
            )
        )

    expenses_by_category = [
        CategoryExpenseItem(
            category=cat,
            monthly_cost=round_currency(vals["monthly"]),
            annual_cost=round_currency(vals["annual"]),
            subscription_count=vals["count"],
        )
        for cat, vals in sorted(cat_map.items(), key=lambda x: x[1]["monthly"], reverse=True)
    ]

    utilization_items.sort(key=lambda x: x.utilization_pct)

    return DashboardExpensesResponse(
        total_monthly_expenses=round_currency(total_monthly),
        total_annual_expenses=round_currency(total_annual),
        total_unused_licenses=total_unused,
        estimated_monthly_unused_license_cost=round_currency(total_unused_cost),
        low_utilization_count=low_util_count,
        expenses_by_category=expenses_by_category,
        license_utilization=utilization_items,
    )


@router.get("/upcoming-renewals", response_model=UpcomingRenewalsResponse)
def get_upcoming_renewals(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
):
    today = date.today()
    cutoff = today + timedelta(days=days)

    upcoming_subs = (
        db.query(Subscription)
        .filter(
            Subscription.status == "Active",
            Subscription.next_renewal_date >= today,
            Subscription.next_renewal_date <= cutoff,
        )
        .order_by(Subscription.next_renewal_date.asc())
        .all()
    )

    all_active = (
        db.query(Subscription)
        .filter(Subscription.status == "Active")
        .order_by(Subscription.next_renewal_date.asc())
        .all()
    )
    serialized_active = [serialize_subscription(s) for s in all_active]

    expiring_7 = [s for s in serialized_active if 0 <= s.days_remaining <= 7]
    expiring_15 = [s for s in serialized_active if 0 <= s.days_remaining <= 15]
    expiring_30 = [s for s in serialized_active if 0 <= s.days_remaining <= 30]

    expired_rows = (
        db.query(Subscription)
        .filter(
            (Subscription.status == "Expired")
            | ((Subscription.status == "Active") & (Subscription.next_renewal_date < today))
        )
        .order_by(Subscription.next_renewal_date.asc())
        .all()
    )

    expiring_assets = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(
            Asset.status != "Retired",
            Asset.warranty_expiry_date >= today,
            Asset.warranty_expiry_date <= cutoff,
        )
        .order_by(Asset.warranty_expiry_date.asc())
        .all()
    )

    return UpcomingRenewalsResponse(
        days=days,
        upcoming_subscriptions=[serialize_subscription(s) for s in upcoming_subs],
        expiring_7_days=expiring_7,
        expiring_15_days=expiring_15,
        expiring_30_days=expiring_30,
        expired_subscriptions=[serialize_subscription(s) for s in expired_rows],
        expiring_warranties=[serialize_asset(a) for a in expiring_assets],
    )
