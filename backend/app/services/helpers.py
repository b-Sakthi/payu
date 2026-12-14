from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.models import ActivityLog, Asset, AssetStatusHistory, Subscription
from app.schemas import AssetResponse, EmployeeBrief, SubscriptionResponse
from app.services.calculations import (
    calculate_annual_equivalent,
    calculate_days_remaining,
    calculate_license_utilization,
    calculate_monthly_equivalent,
    calculate_monthly_unused_license_cost,
    calculate_unused_licenses,
    get_renewal_alert_level,
)


def log_activity(db: Session, entity_type: str, entity_id: int, action: str, description: str) -> None:
    entry = ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        description=description,
    )
    db.add(entry)


def record_asset_status_change(
    db: Session,
    asset_id: int,
    previous_status: str | None,
    new_status: str,
    changed_by: str = "IT Operations Admin",
    notes: str | None = None,
) -> None:
    entry = AssetStatusHistory(
        asset_id=asset_id,
        previous_status=previous_status,
        new_status=new_status,
        changed_by=changed_by,
        notes=notes,
    )
    db.add(entry)


def serialize_asset(asset: Asset) -> AssetResponse:
    today = date.today()
    expiring_soon = (
        asset.status != "Retired"
        and today <= asset.warranty_expiry_date <= today + timedelta(days=30)
    )
    emp_brief = (
        EmployeeBrief.model_validate(asset.assigned_employee)
        if asset.assigned_employee is not None
        else None
    )
    return AssetResponse(
        id=asset.id,
        asset_name=asset.asset_name,
        asset_id=asset.asset_id,
        category=asset.category,
        brand=asset.brand,
        model=asset.model,
        serial_number=asset.serial_number,
        purchase_date=asset.purchase_date,
        purchase_price=asset.purchase_price,
        warranty_expiry_date=asset.warranty_expiry_date,
        status=asset.status,
        assigned_employee_id=asset.assigned_employee_id,
        assigned_employee=emp_brief,
        notes=asset.notes,
        warranty_expiring_soon=expiring_soon,
        created_at=asset.created_at,
        updated_at=asset.updated_at,
    )


def serialize_subscription(sub: Subscription) -> SubscriptionResponse:
    today = date.today()
    unused = calculate_unused_licenses(sub.used_licenses, sub.total_licenses)
    utilization = calculate_license_utilization(sub.used_licenses, sub.total_licenses)
    monthly_eq = calculate_monthly_equivalent(sub.subscription_cost, sub.billing_cycle)
    annual_eq = calculate_annual_equivalent(sub.subscription_cost, sub.billing_cycle)
    unused_cost = calculate_monthly_unused_license_cost(
        sub.subscription_cost, sub.billing_cycle, sub.used_licenses, sub.total_licenses
    )
    days_remaining = calculate_days_remaining(sub.next_renewal_date, today)
    alert_level = get_renewal_alert_level(sub.status, days_remaining)
    renewing_soon = sub.status == "Active" and 0 <= days_remaining <= 30
    return SubscriptionResponse(
        id=sub.id,
        subscription_name=sub.subscription_name,
        service_provider=sub.service_provider,
        category=sub.category,
        subscription_cost=sub.subscription_cost,
        billing_cycle=sub.billing_cycle,
        start_date=sub.start_date,
        next_renewal_date=sub.next_renewal_date,
        total_licenses=sub.total_licenses,
        used_licenses=sub.used_licenses,
        unused_licenses=unused,
        license_utilization_pct=utilization,
        low_utilization=float(utilization) < 50.0,
        monthly_equivalent_cost=monthly_eq,
        annual_equivalent_cost=annual_eq,
        monthly_unused_license_cost=unused_cost,
        status=sub.status,
        auto_renewal=sub.auto_renewal,
        notes=sub.notes,
        renewing_soon=renewing_soon,
        days_remaining=days_remaining,
        renewal_alert_level=alert_level,
        created_at=sub.created_at,
        updated_at=sub.updated_at,
    )
