from datetime import date, datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

EmploymentStatus = Literal["Active", "Inactive"]

AssetCategory = Literal[
    "Laptop",
    "Desktop",
    "Mobile Phone",
    "Monitor",
    "Networking Equipment",
    "Accessories",
    "Other",
]

AssetStatus = Literal["Available", "Assigned", "Under Maintenance", "Retired"]

SubscriptionCategory = Literal[
    "Productivity Software",
    "Cloud Infrastructure",
    "Artificial Intelligence",
    "Developer Tools",
    "Security",
    "Domain and Hosting",
    "Communication",
    "Other",
]

BillingCycle = Literal["Monthly", "Quarterly", "Half-Yearly", "Yearly"]
SubscriptionStatus = Literal["Active", "Expired", "Cancelled"]


# ---------------------------------------------------------------------------
# Employee Schemas
# ---------------------------------------------------------------------------

class EmployeeBase(BaseModel):
    employee_name: str = Field(..., min_length=1, max_length=150)
    employee_id: str = Field(..., min_length=1, max_length=50)
    email: EmailStr
    department: str = Field(..., min_length=1, max_length=100)
    employment_status: EmploymentStatus = "Active"

    @field_validator("employee_name", "employee_id", "department")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    employee_name: Optional[str] = Field(None, min_length=1, max_length=150)
    employee_id: Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = None
    department: Optional[str] = Field(None, min_length=1, max_length=100)
    employment_status: Optional[EmploymentStatus] = None

    @field_validator("employee_name", "employee_id", "department")
    @classmethod
    def strip_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned


class AssetBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_name: str
    asset_id: str
    category: str
    brand: str
    model: str
    status: str


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_name: str
    employee_id: str
    email: str
    department: str
    employment_status: str
    assigned_assets_count: int = 0
    created_at: datetime
    updated_at: datetime


class EmployeeAssetHistoryResponse(BaseModel):
    id: int
    employee_id: int
    asset_id: int
    asset_code: str
    asset_name: str
    category: str
    brand: str
    model: str
    assigned_at: datetime
    returned_at: Optional[datetime] = None
    assigned_by: str
    returned_by: Optional[str] = None
    notes: Optional[str] = None
    is_active: bool


class EmployeeDetailResponse(EmployeeResponse):
    assets: list[AssetBrief] = []
    asset_history: list[EmployeeAssetHistoryResponse] = []


class PaginatedEmployeesResponse(BaseModel):
    items: list[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------------------------------------------------------------------------
# Asset Schemas
# ---------------------------------------------------------------------------

class EmployeeBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_name: str
    employee_id: str
    email: str
    department: str
    employment_status: str


class AssetBase(BaseModel):
    asset_name: str = Field(..., min_length=1, max_length=200)
    asset_id: str = Field(..., min_length=1, max_length=50)
    category: AssetCategory
    brand: str = Field(..., min_length=1, max_length=100)
    model: str = Field(..., min_length=1, max_length=150)
    serial_number: str = Field(..., min_length=1, max_length=150)
    purchase_date: date
    purchase_price: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: date
    notes: Optional[str] = None

    @field_validator("asset_name", "asset_id", "brand", "model", "serial_number")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned

    @model_validator(mode="after")
    def validate_dates(self):
        if self.warranty_expiry_date < self.purchase_date:
            raise ValueError("Warranty expiry date cannot precede purchase date")
        return self


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    asset_name: Optional[str] = Field(None, min_length=1, max_length=200)
    asset_id: Optional[str] = Field(None, min_length=1, max_length=50)
    category: Optional[AssetCategory] = None
    brand: Optional[str] = Field(None, min_length=1, max_length=100)
    model: Optional[str] = Field(None, min_length=1, max_length=150)
    serial_number: Optional[str] = Field(None, min_length=1, max_length=150)
    purchase_date: Optional[date] = None
    purchase_price: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: Optional[date] = None
    status: Optional[AssetStatus] = None
    notes: Optional[str] = None


class AssetAssignRequest(BaseModel):
    employee_id: int = Field(..., gt=0)
    assigned_by: str = Field("IT Operations Admin", min_length=1, max_length=150)
    notes: Optional[str] = None


class AssetUnassignRequest(BaseModel):
    returned_by: str = Field("IT Operations Admin", min_length=1, max_length=150)
    notes: Optional[str] = None


class AssetStatusUpdateRequest(BaseModel):
    status: AssetStatus
    changed_by: str = Field("IT Operations Admin", min_length=1, max_length=150)
    notes: Optional[str] = None


class AssetStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_id: int
    previous_status: Optional[str] = None
    new_status: str
    changed_by: str
    notes: Optional[str] = None
    changed_at: datetime


class AssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_name: str
    asset_id: str
    category: str
    brand: str
    model: str
    serial_number: str
    purchase_date: date
    purchase_price: Decimal
    warranty_expiry_date: date
    status: str
    assigned_employee_id: Optional[int] = None
    assigned_employee: Optional[EmployeeBrief] = None
    notes: Optional[str] = None
    warranty_expiring_soon: bool = False
    created_at: datetime
    updated_at: datetime


class PaginatedAssetsResponse(BaseModel):
    items: list[AssetResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------------------------------------------------------------------------
# Subscription Schemas
# ---------------------------------------------------------------------------

class SubscriptionBase(BaseModel):
    subscription_name: str = Field(..., min_length=1, max_length=200)
    service_provider: str = Field(..., min_length=1, max_length=150)
    category: SubscriptionCategory
    subscription_cost: Decimal = Field(..., gt=0, max_digits=12, decimal_places=2)
    billing_cycle: BillingCycle
    start_date: date
    next_renewal_date: date
    total_licenses: int = Field(..., gt=0)
    used_licenses: int = Field(0, ge=0)
    status: SubscriptionStatus = "Active"
    auto_renewal: bool = True
    notes: Optional[str] = None

    @field_validator("subscription_name", "service_provider")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace")
        return cleaned

    @model_validator(mode="after")
    def validate_business_rules(self):
        if self.next_renewal_date < self.start_date:
            raise ValueError("Next renewal date cannot precede start date")
        if self.used_licenses > self.total_licenses:
            raise ValueError("Used licenses cannot exceed total licenses")
        return self


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionUpdate(BaseModel):
    subscription_name: Optional[str] = Field(None, min_length=1, max_length=200)
    service_provider: Optional[str] = Field(None, min_length=1, max_length=150)
    category: Optional[SubscriptionCategory] = None
    subscription_cost: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    billing_cycle: Optional[BillingCycle] = None
    start_date: Optional[date] = None
    next_renewal_date: Optional[date] = None
    total_licenses: Optional[int] = Field(None, gt=0)
    used_licenses: Optional[int] = Field(None, ge=0)
    status: Optional[SubscriptionStatus] = None
    auto_renewal: Optional[bool] = None
    notes: Optional[str] = None


class SubscriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subscription_name: str
    service_provider: str
    category: str
    subscription_cost: Decimal
    billing_cycle: str
    start_date: date
    next_renewal_date: date
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    license_utilization_pct: Decimal
    low_utilization: bool
    monthly_equivalent_cost: Decimal
    annual_equivalent_cost: Decimal
    monthly_unused_license_cost: Decimal
    status: str
    auto_renewal: bool
    notes: Optional[str] = None
    renewing_soon: bool = False
    days_remaining: int = 0
    renewal_alert_level: str = "ok"
    created_at: datetime
    updated_at: datetime


class PaginatedSubscriptionsResponse(BaseModel):
    items: list[SubscriptionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ---------------------------------------------------------------------------
# Dashboard & Analytics Schemas
# ---------------------------------------------------------------------------

class DistributionItem(BaseModel):
    name: str
    count: int


class CategoryExpenseItem(BaseModel):
    category: str
    monthly_cost: Decimal
    annual_cost: Decimal
    subscription_count: int


class LicenseUtilizationItem(BaseModel):
    id: int
    subscription_name: str
    service_provider: str
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    utilization_pct: Decimal
    low_utilization: bool
    monthly_unused_cost: Decimal


class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    entity_type: str
    entity_id: int
    action: str
    description: str
    created_at: datetime


class DashboardSummaryResponse(BaseModel):
    total_assets: int
    assigned_assets: int
    available_assets: int
    assets_under_maintenance: int
    retired_assets: int
    total_asset_purchase_value: Decimal
    active_subscriptions: int
    monthly_subscription_expenses: Decimal
    annual_subscription_expenses: Decimal
    renewals_within_30_days: int
    warranties_expiring_within_30_days: int
    unused_software_licenses: int
    estimated_monthly_unused_license_cost: Decimal
    asset_distribution_by_category: list[DistributionItem]
    asset_distribution_by_status: list[DistributionItem]
    recently_added_assets: list[AssetResponse]
    recent_activity: list[ActivityLogResponse]


class DashboardExpensesResponse(BaseModel):
    total_monthly_expenses: Decimal
    total_annual_expenses: Decimal
    total_unused_licenses: int
    estimated_monthly_unused_license_cost: Decimal
    low_utilization_count: int
    expenses_by_category: list[CategoryExpenseItem]
    license_utilization: list[LicenseUtilizationItem]


class UpcomingRenewalsResponse(BaseModel):
    days: int
    upcoming_subscriptions: list[SubscriptionResponse]
    expiring_7_days: list[SubscriptionResponse] = []
    expiring_15_days: list[SubscriptionResponse] = []
    expiring_30_days: list[SubscriptionResponse] = []
    expired_subscriptions: list[SubscriptionResponse] = []
    expiring_warranties: list[AssetResponse]
