import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import asc, desc, func, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Asset, Employee, EmployeeAssetHistory
from app.schemas import (
    AssetBrief,
    EmployeeAssetHistoryResponse,
    EmployeeCreate,
    EmployeeDetailResponse,
    EmployeeResponse,
    EmployeeUpdate,
    PaginatedEmployeesResponse,
)
from app.services.helpers import log_activity

router = APIRouter(prefix="/employees", tags=["Employees"])


def _to_employee_response(emp: Employee) -> EmployeeResponse:
    return EmployeeResponse(
        id=emp.id,
        employee_name=emp.employee_name,
        employee_id=emp.employee_id,
        email=emp.email,
        department=emp.department,
        employment_status=emp.employment_status,
        assigned_assets_count=len(emp.assets) if emp.assets is not None else 0,
        created_at=emp.created_at,
        updated_at=emp.updated_at,
    )


@router.post("", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate, db: Session = Depends(get_db)):
    if db.query(Employee).filter(Employee.employee_id == payload.employee_id).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Employee ID '{payload.employee_id}' already exists.",
        )
    if db.query(Employee).filter(func.lower(Employee.email) == payload.email.lower()).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Email '{payload.email}' is already registered.",
        )

    employee = Employee(
        employee_name=payload.employee_name,
        employee_id=payload.employee_id,
        email=payload.email.lower(),
        department=payload.department,
        employment_status=payload.employment_status,
    )
    db.add(employee)
    db.flush()
    log_activity(
        db,
        entity_type="employee",
        entity_id=employee.id,
        action="CREATED",
        description=f"Added employee {employee.employee_name} ({employee.employee_id})",
    )
    db.commit()
    db.refresh(employee)
    return _to_employee_response(employee)


@router.get("", response_model=PaginatedEmployeesResponse)
def list_employees(
    search: Optional[str] = Query(None, description="Search by name, employee ID, email, or department"),
    department: Optional[str] = Query(None),
    employment_status: Optional[str] = Query(None),
    sort_by: str = Query("created_at", pattern="^(employee_name|employee_id|department|employment_status|created_at)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Employee).options(joinedload(Employee.assets))

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.employee_name.ilike(term),
                Employee.employee_id.ilike(term),
                Employee.email.ilike(term),
                Employee.department.ilike(term),
            )
        )
    if department:
        query = query.filter(Employee.department == department)
    if employment_status:
        query = query.filter(Employee.employment_status == employment_status)

    total = query.count()

    sort_col = getattr(Employee, sort_by)
    order_fn = asc if sort_order == "asc" else desc
    employees = (
        query.order_by(order_fn(sort_col))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    total_pages = max(1, math.ceil(total / page_size))
    return PaginatedEmployeesResponse(
        items=[_to_employee_response(e) for e in employees],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def _serialize_history(h: EmployeeAssetHistory) -> EmployeeAssetHistoryResponse:
    return EmployeeAssetHistoryResponse(
        id=h.id,
        employee_id=h.employee_id,
        asset_id=h.asset_id,
        asset_code=h.asset.asset_id,
        asset_name=h.asset.asset_name,
        category=h.asset.category,
        brand=h.asset.brand,
        model=h.asset.model,
        assigned_at=h.assigned_at,
        returned_at=h.returned_at,
        assigned_by=h.assigned_by,
        returned_by=h.returned_by,
        notes=h.notes,
        is_active=h.returned_at is None,
    )


@router.get("/{employee_pk}", response_model=EmployeeDetailResponse)
def get_employee(employee_pk: int, db: Session = Depends(get_db)):
    employee = (
        db.query(Employee)
        .options(joinedload(Employee.assets))
        .filter(Employee.id == employee_pk)
        .first()
    )
    if not employee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")

    history_rows = (
        db.query(EmployeeAssetHistory)
        .options(joinedload(EmployeeAssetHistory.asset))
        .filter(EmployeeAssetHistory.employee_id == employee_pk)
        .order_by(desc(EmployeeAssetHistory.assigned_at), desc(EmployeeAssetHistory.id))
        .all()
    )

    return EmployeeDetailResponse(
        id=employee.id,
        employee_name=employee.employee_name,
        employee_id=employee.employee_id,
        email=employee.email,
        department=employee.department,
        employment_status=employee.employment_status,
        assigned_assets_count=len(employee.assets),
        assets=[AssetBrief.model_validate(a) for a in employee.assets],
        asset_history=[_serialize_history(h) for h in history_rows],
        created_at=employee.created_at,
        updated_at=employee.updated_at,
    )


@router.get("/{employee_pk}/asset-history", response_model=list[EmployeeAssetHistoryResponse])
def get_employee_asset_history(employee_pk: int, db: Session = Depends(get_db)):
    employee = db.query(Employee).filter(Employee.id == employee_pk).first()
    if not employee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")

    history_rows = (
        db.query(EmployeeAssetHistory)
        .options(joinedload(EmployeeAssetHistory.asset))
        .filter(EmployeeAssetHistory.employee_id == employee_pk)
        .order_by(desc(EmployeeAssetHistory.assigned_at), desc(EmployeeAssetHistory.id))
        .all()
    )
    return [_serialize_history(h) for h in history_rows]


@router.patch("/{employee_pk}", response_model=EmployeeResponse)
def update_employee(employee_pk: int, payload: EmployeeUpdate, db: Session = Depends(get_db)):
    employee = (
        db.query(Employee)
        .options(joinedload(Employee.assets))
        .filter(Employee.id == employee_pk)
        .first()
    )
    if not employee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")

    update_data = payload.model_dump(exclude_unset=True)

    if "employee_id" in update_data and update_data["employee_id"] != employee.employee_id:
        if db.query(Employee).filter(Employee.employee_id == update_data["employee_id"], Employee.id != employee_pk).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Employee ID '{update_data['employee_id']}' already exists.",
            )

    if "email" in update_data and update_data["email"].lower() != employee.email.lower():
        if db.query(Employee).filter(func.lower(Employee.email) == update_data["email"].lower(), Employee.id != employee_pk).first():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Email '{update_data['email']}' is already registered.",
            )
        update_data["email"] = update_data["email"].lower()

    for field, value in update_data.items():
        setattr(employee, field, value)

    log_activity(
        db,
        entity_type="employee",
        entity_id=employee.id,
        action="UPDATED",
        description=f"Updated employee {employee.employee_name} ({employee.employee_id})",
    )
    db.commit()
    db.refresh(employee)
    return _to_employee_response(employee)
