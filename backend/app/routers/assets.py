from datetime import date, datetime, timedelta, timezone
import math
from typing import Optional

from fastapi import APIRouter, Body, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Asset, AssetStatusHistory, Employee, EmployeeAssetHistory
from app.schemas import (
    AssetAssignRequest,
    AssetCreate,
    AssetResponse,
    AssetStatusHistoryResponse,
    AssetStatusUpdateRequest,
    AssetUnassignRequest,
    AssetUpdate,
    PaginatedAssetsResponse,
)
from app.services.helpers import log_activity, record_asset_status_change, serialize_asset

router = APIRouter(prefix="/assets", tags=["IT Assets"])


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(payload: AssetCreate, db: Session = Depends(get_db)):
    if db.query(Asset).filter(Asset.asset_id == payload.asset_id).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Asset ID '{payload.asset_id}' already exists.",
        )

    asset = Asset(
        asset_name=payload.asset_name,
        asset_id=payload.asset_id,
        category=payload.category,
        brand=payload.brand,
        model=payload.model,
        serial_number=payload.serial_number,
        purchase_date=payload.purchase_date,
        purchase_price=payload.purchase_price,
        warranty_expiry_date=payload.warranty_expiry_date,
        status="Available",
        assigned_employee_id=None,
        notes=payload.notes,
    )
    db.add(asset)
    db.flush()
    record_asset_status_change(
        db,
        asset_id=asset.id,
        previous_status=None,
        new_status="Available",
        notes="Initial asset registration",
    )
    log_activity(
        db,
        entity_type="asset",
        entity_id=asset.id,
        action="CREATED",
        description=f"Added IT asset {asset.asset_name} ({asset.asset_id})",
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.get("", response_model=PaginatedAssetsResponse)
def list_assets(
    search: Optional[str] = Query(None, description="Search by name, asset ID, brand, model, or serial number"),
    category: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    assigned_employee_id: Optional[int] = Query(None),
    warranty_expiring_days: Optional[int] = Query(None, ge=1, le=365),
    sort_by: str = Query(
        "created_at",
        pattern="^(asset_name|asset_id|category|purchase_date|purchase_price|warranty_expiry_date|status|created_at)$",
    ),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Asset).options(joinedload(Asset.assigned_employee))

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Asset.asset_name.ilike(term),
                Asset.asset_id.ilike(term),
                Asset.brand.ilike(term),
                Asset.model.ilike(term),
                Asset.serial_number.ilike(term),
            )
        )
    if category:
        query = query.filter(Asset.category == category)
    if status_filter:
        query = query.filter(Asset.status == status_filter)
    if assigned_employee_id is not None:
        query = query.filter(Asset.assigned_employee_id == assigned_employee_id)
    if warranty_expiring_days is not None:
        today = date.today()
        query = query.filter(
            Asset.status != "Retired",
            Asset.warranty_expiry_date >= today,
            Asset.warranty_expiry_date <= today + timedelta(days=warranty_expiring_days),
        )

    total = query.count()

    sort_col = getattr(Asset, sort_by)
    order_fn = asc if sort_order == "asc" else desc
    assets = (
        query.order_by(order_fn(sort_col))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    total_pages = max(1, math.ceil(total / page_size))
    return PaginatedAssetsResponse(
        items=[serialize_asset(a) for a in assets],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{asset_pk}", response_model=AssetResponse)
def get_asset(asset_pk: int, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    return serialize_asset(asset)


@router.patch("/{asset_pk}", response_model=AssetResponse)
def update_asset(asset_pk: int, payload: AssetUpdate, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")

    update_data = payload.model_dump(exclude_unset=True)

    if "asset_id" in update_data and update_data["asset_id"] != asset.asset_id:
        if db.query(Asset).filter(Asset.asset_id == update_data["asset_id"], Asset.id != asset_pk).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Asset ID '{update_data['asset_id']}' already exists.",
            )

    new_purchase_date = update_data.get("purchase_date", asset.purchase_date)
    new_warranty_date = update_data.get("warranty_expiry_date", asset.warranty_expiry_date)
    if new_warranty_date < new_purchase_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Warranty expiry date cannot precede purchase date.",
        )

    if "status" in update_data:
        new_status = update_data["status"]
        if new_status == "Assigned" and asset.assigned_employee_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Use the /assets/{id}/assign endpoint to assign an asset to an employee.",
            )
        if new_status != "Assigned" and asset.assigned_employee_id is not None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unassign the asset first before changing its status.",
            )

    prev_status = asset.status
    for field, value in update_data.items():
        setattr(asset, field, value)

    if "status" in update_data and update_data["status"] != prev_status:
        record_asset_status_change(
            db,
            asset_id=asset.id,
            previous_status=prev_status,
            new_status=update_data["status"],
            notes="Status updated via asset edit",
        )

    log_activity(
        db,
        entity_type="asset",
        entity_id=asset.id,
        action="UPDATED",
        description=f"Updated IT asset {asset.asset_name} ({asset.asset_id})",
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.post("/{asset_pk}/assign", response_model=AssetResponse)
def assign_asset(asset_pk: int, payload: AssetAssignRequest, db: Session = Depends(get_db)):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")

    if asset.status != "Available" or asset.assigned_employee_id is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Asset cannot be assigned because its current status is '{asset.status}'. Only 'Available' assets can be assigned.",
        )

    employee = db.query(Employee).filter(Employee.id == payload.employee_id).first()
    if not employee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")

    if employee.employment_status != "Active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot assign asset to inactive employee '{employee.employee_name}'. Only active employees can receive assets.",
        )

    prev_status = asset.status
    asset.assigned_employee_id = employee.id
    asset.status = "Assigned"

    db.add(
        EmployeeAssetHistory(
            employee_id=employee.id,
            asset_id=asset.id,
            assigned_at=datetime.now(timezone.utc),
            assigned_by=payload.assigned_by,
            notes=payload.notes,
        )
    )
    record_asset_status_change(
        db,
        asset_id=asset.id,
        previous_status=prev_status,
        new_status="Assigned",
        changed_by=payload.assigned_by,
        notes=payload.notes or f"Assigned to {employee.employee_name} ({employee.employee_id})",
    )
    log_activity(
        db,
        entity_type="asset",
        entity_id=asset.id,
        action="ASSIGNED",
        description=f"Assigned {asset.asset_name} ({asset.asset_id}) to {employee.employee_name}",
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.post("/{asset_pk}/unassign", response_model=AssetResponse)
def unassign_asset(
    asset_pk: int,
    payload: Optional[AssetUnassignRequest] = Body(default=None),
    db: Session = Depends(get_db),
):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")

    if asset.status != "Assigned" or asset.assigned_employee_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Asset is not currently assigned to any employee.",
        )

    prev_name = asset.assigned_employee.employee_name if asset.assigned_employee else "employee"
    prev_status = asset.status
    asset.assigned_employee_id = None
    asset.status = "Available"

    returned_by = payload.returned_by if payload else "IT Operations Admin"
    notes = (payload.notes if payload and payload.notes else None) or f"Returned from {prev_name}"

    open_assignment = (
        db.query(EmployeeAssetHistory)
        .filter(
            EmployeeAssetHistory.asset_id == asset.id,
            EmployeeAssetHistory.returned_at.is_(None),
        )
        .order_by(desc(EmployeeAssetHistory.assigned_at), desc(EmployeeAssetHistory.id))
        .first()
    )
    if open_assignment:
        open_assignment.returned_at = datetime.now(timezone.utc)
        open_assignment.returned_by = returned_by
        if payload and payload.notes:
            open_assignment.notes = payload.notes

    record_asset_status_change(
        db,
        asset_id=asset.id,
        previous_status=prev_status,
        new_status="Available",
        changed_by=returned_by,
        notes=notes,
    )
    log_activity(
        db,
        entity_type="asset",
        entity_id=asset.id,
        action="UNASSIGNED",
        description=f"Unassigned {asset.asset_name} ({asset.asset_id}) from {prev_name}",
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.patch("/{asset_pk}/status", response_model=AssetResponse)
def update_asset_status(
    asset_pk: int,
    payload: AssetStatusUpdateRequest,
    db: Session = Depends(get_db),
):
    asset = (
        db.query(Asset)
        .options(joinedload(Asset.assigned_employee))
        .filter(Asset.id == asset_pk)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")

    if payload.status == "Assigned" and asset.assigned_employee_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Use /assets/{id}/assign to assign an asset to an employee.",
        )
    if payload.status != "Assigned" and asset.assigned_employee_id is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unassign the asset first before changing its lifecycle status.",
        )
    if payload.status == asset.status:
        return serialize_asset(asset)

    prev_status = asset.status
    asset.status = payload.status
    record_asset_status_change(
        db,
        asset_id=asset.id,
        previous_status=prev_status,
        new_status=payload.status,
        changed_by=payload.changed_by,
        notes=payload.notes or f"Lifecycle status changed from {prev_status} to {payload.status}",
    )
    log_activity(
        db,
        entity_type="asset",
        entity_id=asset.id,
        action="STATUS_CHANGED",
        description=f"Changed {asset.asset_name} ({asset.asset_id}) status from {prev_status} to {payload.status}",
    )
    db.commit()
    db.refresh(asset)
    return serialize_asset(asset)


@router.get("/{asset_pk}/history", response_model=list[AssetStatusHistoryResponse])
def get_asset_status_history(asset_pk: int, db: Session = Depends(get_db)):
    asset = db.query(Asset).filter(Asset.id == asset_pk).first()
    if not asset:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Asset not found.")
    history = (
        db.query(AssetStatusHistory)
        .filter(AssetStatusHistory.asset_id == asset_pk)
        .order_by(desc(AssetStatusHistory.changed_at), desc(AssetStatusHistory.id))
        .all()
    )
    return [AssetStatusHistoryResponse.model_validate(h) for h in history]
