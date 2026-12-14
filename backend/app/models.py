from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    employee_name: Mapped[str] = mapped_column(String(150), nullable=False)
    employee_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    department: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    employment_status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="Active", index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    assets: Mapped[list["Asset"]] = relationship("Asset", back_populates="assigned_employee")
    asset_history: Mapped[list["EmployeeAssetHistory"]] = relationship(
        "EmployeeAssetHistory",
        back_populates="employee",
        cascade="all, delete-orphan",
        order_by="desc(EmployeeAssetHistory.assigned_at), desc(EmployeeAssetHistory.id)",
    )

    __table_args__ = (
        CheckConstraint("employment_status IN ('Active', 'Inactive')", name="chk_employee_status"),
    )


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_name: Mapped[str] = mapped_column(String(200), nullable=False)
    asset_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    model: Mapped[str] = mapped_column(String(150), nullable=False)
    serial_number: Mapped[str] = mapped_column(String(150), nullable=False)
    purchase_date: Mapped[date] = mapped_column(Date, nullable=False)
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    warranty_expiry_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="Available", index=True)
    assigned_employee_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("employees.id", ondelete="SET NULL"), nullable=True, index=True
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    assigned_employee: Mapped[Optional["Employee"]] = relationship("Employee", back_populates="assets")
    status_history: Mapped[list["AssetStatusHistory"]] = relationship(
        "AssetStatusHistory",
        back_populates="asset",
        cascade="all, delete-orphan",
        order_by="desc(AssetStatusHistory.changed_at), desc(AssetStatusHistory.id)",
    )

    __table_args__ = (
        CheckConstraint(
            "category IN ('Laptop', 'Desktop', 'Mobile Phone', 'Monitor', 'Networking Equipment', 'Accessories', 'Other')",
            name="chk_asset_category",
        ),
        CheckConstraint(
            "status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')",
            name="chk_asset_status",
        ),
        CheckConstraint("purchase_price > 0", name="chk_asset_purchase_price_positive"),
        CheckConstraint("warranty_expiry_date >= purchase_date", name="chk_warranty_after_purchase"),
    )


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subscription_name: Mapped[str] = mapped_column(String(200), nullable=False)
    service_provider: Mapped[str] = mapped_column(String(150), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    subscription_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    billing_cycle: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    next_renewal_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    total_licenses: Mapped[int] = mapped_column(Integer, nullable=False)
    used_licenses: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="Active", index=True)
    auto_renewal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "category IN ('Productivity Software', 'Cloud Infrastructure', 'Artificial Intelligence', 'Developer Tools', 'Security', 'Domain and Hosting', 'Communication', 'Other')",
            name="chk_subscription_category",
        ),
        CheckConstraint(
            "billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')",
            name="chk_subscription_billing_cycle",
        ),
        CheckConstraint(
            "status IN ('Active', 'Expired', 'Cancelled')",
            name="chk_subscription_status",
        ),
        CheckConstraint("subscription_cost > 0", name="chk_subscription_cost_positive"),
        CheckConstraint("total_licenses > 0", name="chk_total_licenses_positive"),
        CheckConstraint("used_licenses >= 0", name="chk_used_licenses_non_negative"),
        CheckConstraint("used_licenses <= total_licenses", name="chk_used_lte_total"),
        CheckConstraint("next_renewal_date >= start_date", name="chk_renewal_after_start"),
    )


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    entity_type: Mapped[str] = mapped_column(String(30), nullable=False)
    entity_id: Mapped[int] = mapped_column(Integer, nullable=False)
    action: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )


class AssetStatusHistory(Base):
    __tablename__ = "asset_status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    asset_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_status: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    new_status: Mapped[str] = mapped_column(String(30), nullable=False)
    changed_by: Mapped[str] = mapped_column(String(150), nullable=False, default="IT Operations Admin")
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    asset: Mapped["Asset"] = relationship("Asset", back_populates="status_history")

    __table_args__ = (
        CheckConstraint(
            "new_status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')",
            name="chk_asset_status_history_new_status",
        ),
    )


class EmployeeAssetHistory(Base):
    __tablename__ = "employee_asset_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    employee_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("employees.id", ondelete="CASCADE"), nullable=False, index=True
    )
    asset_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    returned_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    assigned_by: Mapped[str] = mapped_column(String(150), nullable=False, default="IT Operations Admin")
    returned_by: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    employee: Mapped["Employee"] = relationship("Employee", back_populates="asset_history")
    asset: Mapped["Asset"] = relationship("Asset")
