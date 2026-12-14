export type EmploymentStatus = "Active" | "Inactive";

export type AssetCategory =
  | "Laptop"
  | "Desktop"
  | "Mobile Phone"
  | "Monitor"
  | "Networking Equipment"
  | "Accessories"
  | "Other";

export type AssetStatus = "Available" | "Assigned" | "Under Maintenance" | "Retired";

export type SubscriptionCategory =
  | "Productivity Software"
  | "Cloud Infrastructure"
  | "Artificial Intelligence"
  | "Developer Tools"
  | "Security"
  | "Domain and Hosting"
  | "Communication"
  | "Other";

export type BillingCycle = "Monthly" | "Quarterly" | "Half-Yearly" | "Yearly";
export type SubscriptionStatus = "Active" | "Expired" | "Cancelled";

export interface EmployeeBrief {
  id: number;
  employee_name: string;
  employee_id: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
}

export interface Employee {
  id: number;
  employee_name: string;
  employee_id: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
  assigned_assets_count: number;
  created_at: string;
  updated_at: string;
}

export interface AssetBrief {
  id: number;
  asset_name: string;
  asset_id: string;
  category: AssetCategory;
  brand: string;
  model: string;
  status: AssetStatus;
}

export interface EmployeeAssetHistory {
  id: number;
  employee_id: number;
  asset_id: number;
  asset_code: string;
  asset_name: string;
  category: AssetCategory;
  brand: string;
  model: string;
  assigned_at: string;
  returned_at: string | null;
  assigned_by: string;
  returned_by: string | null;
  notes: string | null;
  is_active: boolean;
}

export interface EmployeeDetail extends Employee {
  assets: AssetBrief[];
  asset_history: EmployeeAssetHistory[];
}

export interface Asset {
  id: number;
  asset_name: string;
  asset_id: string;
  category: AssetCategory;
  brand: string;
  model: string;
  serial_number: string;
  purchase_date: string;
  purchase_price: string;
  warranty_expiry_date: string;
  status: AssetStatus;
  assigned_employee_id: number | null;
  assigned_employee: EmployeeBrief | null;
  notes: string | null;
  warranty_expiring_soon: boolean;
  created_at: string;
  updated_at: string;
}

export interface AssetStatusHistory {
  id: number;
  asset_id: number;
  previous_status: AssetStatus | null;
  new_status: AssetStatus;
  changed_by: string;
  notes: string | null;
  changed_at: string;
}

export interface Subscription {
  id: number;
  subscription_name: string;
  service_provider: string;
  category: SubscriptionCategory;
  subscription_cost: string;
  billing_cycle: BillingCycle;
  start_date: string;
  next_renewal_date: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  license_utilization_pct: string;
  low_utilization: boolean;
  monthly_equivalent_cost: string;
  annual_equivalent_cost: string;
  monthly_unused_license_cost: string;
  status: SubscriptionStatus;
  auto_renewal: boolean;
  notes: string | null;
  renewing_soon: boolean;
  days_remaining: number;
  renewal_alert_level: string;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DistributionItem {
  name: string;
  count: number;
}

export interface ActivityLog {
  id: number;
  entity_type: string;
  entity_id: number;
  action: string;
  description: string;
  created_at: string;
}

export interface DashboardSummary {
  total_assets: number;
  assigned_assets: number;
  available_assets: number;
  assets_under_maintenance: number;
  retired_assets: number;
  total_asset_purchase_value: string;
  active_subscriptions: number;
  monthly_subscription_expenses: string;
  annual_subscription_expenses: string;
  renewals_within_30_days: number;
  warranties_expiring_within_30_days: number;
  unused_software_licenses: number;
  estimated_monthly_unused_license_cost: string;
  asset_distribution_by_category: DistributionItem[];
  asset_distribution_by_status: DistributionItem[];
  recently_added_assets: Asset[];
  recent_activity: ActivityLog[];
}

export interface CategoryExpenseItem {
  category: string;
  monthly_cost: string;
  annual_cost: string;
  subscription_count: number;
}

export interface LicenseUtilizationItem {
  id: number;
  subscription_name: string;
  service_provider: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  utilization_pct: string;
  low_utilization: boolean;
  monthly_unused_cost: string;
}

export interface DashboardExpenses {
  total_monthly_expenses: string;
  total_annual_expenses: string;
  total_unused_licenses: number;
  estimated_monthly_unused_license_cost: string;
  low_utilization_count: number;
  expenses_by_category: CategoryExpenseItem[];
  license_utilization: LicenseUtilizationItem[];
}

export interface UpcomingRenewals {
  days: number;
  upcoming_subscriptions: Subscription[];
  expiring_7_days: Subscription[];
  expiring_15_days: Subscription[];
  expiring_30_days: Subscription[];
  expired_subscriptions: Subscription[];
  expiring_warranties: Asset[];
}

export interface ReportsSummary {
  total_assets: number;
  total_asset_value: string;
  total_subscriptions: number;
  active_subscriptions: number;
  monthly_subscription_spend: string;
  annual_subscription_spend: string;
  unused_licenses: number;
  monthly_unused_license_cost: string;
}
