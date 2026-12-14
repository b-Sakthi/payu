import type {
  Asset,
  AssetStatus,
  AssetStatusHistory,
  DashboardExpenses,
  DashboardSummary,
  Employee,
  EmployeeAssetHistory,
  EmployeeDetail,
  PaginatedResponse,
  ReportsSummary,
  Subscription,
  UpcomingRenewals,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.detail) {
        detail = typeof errJson.detail === "string" ? errJson.detail : JSON.stringify(errJson.detail);
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  // Dashboard
  getDashboardSummary: () => request<DashboardSummary>("/dashboard/summary"),
  getDashboardExpenses: () => request<DashboardExpenses>("/dashboard/expenses"),
  getUpcomingRenewals: (days = 30) =>
    request<UpcomingRenewals>(`/dashboard/upcoming-renewals${toQuery({ days })}`),

  // Employees
  listEmployees: (params: {
    search?: string;
    department?: string;
    employment_status?: string;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  } = {}) => request<PaginatedResponse<Employee>>(`/employees${toQuery(params)}`),
  getEmployee: (id: number) => request<EmployeeDetail>(`/employees/${id}`),
  getEmployeeAssetHistory: (id: number) =>
    request<EmployeeAssetHistory[]>(`/employees/${id}/asset-history`),
  createEmployee: (data: Partial<Employee>) =>
    request<Employee>("/employees", { method: "POST", body: JSON.stringify(data) }),
  updateEmployee: (id: number, data: Partial<Employee>) =>
    request<Employee>(`/employees/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Assets
  listAssets: (params: {
    search?: string;
    category?: string;
    status?: string;
    assigned_employee_id?: number;
    warranty_expiring_days?: number;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  } = {}) => request<PaginatedResponse<Asset>>(`/assets${toQuery(params)}`),
  getAsset: (id: number) => request<Asset>(`/assets/${id}`),
  createAsset: (data: Record<string, unknown>) =>
    request<Asset>("/assets", { method: "POST", body: JSON.stringify(data) }),
  updateAsset: (id: number, data: Record<string, unknown>) =>
    request<Asset>(`/assets/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  assignAsset: (id: number, employee_id: number) =>
    request<Asset>(`/assets/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ employee_id }),
    }),
  unassignAsset: (id: number) =>
    request<Asset>(`/assets/${id}/unassign`, { method: "POST" }),
  updateAssetStatus: (id: number, status: AssetStatus, notes?: string) =>
    request<Asset>(`/assets/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, notes }),
    }),
  getAssetHistory: (id: number) =>
    request<AssetStatusHistory[]>(`/assets/${id}/history`),

  // Subscriptions
  listSubscriptions: (params: {
    search?: string;
    category?: string;
    billing_cycle?: string;
    status?: string;
    low_utilization?: boolean;
    renewing_within_days?: number;
    renewal_status?: string;
    sort_by?: string;
    sort_order?: string;
    page?: number;
    page_size?: number;
  } = {}) => request<PaginatedResponse<Subscription>>(`/subscriptions${toQuery(params)}`),
  getSubscription: (id: number) => request<Subscription>(`/subscriptions/${id}`),
  createSubscription: (data: Record<string, unknown>) =>
    request<Subscription>("/subscriptions", { method: "POST", body: JSON.stringify(data) }),
  updateSubscription: (id: number, data: Record<string, unknown>) =>
    request<Subscription>(`/subscriptions/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  renewSubscription: (id: number) =>
    request<Subscription>(`/subscriptions/${id}/renew`, { method: "POST" }),

  // Reports
  getReportsSummary: (params: { start_date?: string; end_date?: string } = {}) =>
    request<ReportsSummary>(`/reports/summary${toQuery(params)}`),
  getExportUrl: (
    kind: "assets" | "subscriptions" | "expenses",
    format: "csv" | "pdf",
    params: { start_date?: string; end_date?: string; status?: string; category?: string } = {}
  ) => `${API_BASE}/reports/${kind}/export${toQuery({ format, ...params })}`,
};
