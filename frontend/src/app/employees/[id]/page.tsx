"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, History, Laptop, Mail, Building2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { EmployeeDetail } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function EmployeeDetailPage() {
  const params = useParams();
  const employeeId = Number(params.id);

  const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEmployee = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getEmployee(employeeId);
      setEmployee(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Employee not found");
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    if (!Number.isNaN(employeeId)) {
      loadEmployee();
    }
  }, [employeeId, loadEmployee]);

  if (loading) {
    return <div className="p-6 text-xs text-stone-500">Loading employee profile...</div>;
  }

  if (error || !employee) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6 text-sm text-red-700 space-y-3">
        <p>{error || "Employee not found."}</p>
        <Link href="/employees" className="text-xs font-medium underline text-charcoal-900">
          Back to Employees
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/employees"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-charcoal-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Employees
        </Link>
      </div>

      {/* Employee Summary Card */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 bg-cream-50 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-xs text-stone-500">{employee.employee_id}</span>
            <h2 className="text-base font-semibold text-charcoal-900">
              {employee.employee_name}
            </h2>
          </div>
          <StatusBadge label={employee.employment_status} />
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-champagne-600 shrink-0" />
            <div>
              <p className="text-xs text-stone-500">Work Email</p>
              <p className="font-medium text-charcoal-900">{employee.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Building2 className="w-4 h-4 text-champagne-600 shrink-0" />
            <div>
              <p className="text-xs text-stone-500">Department</p>
              <p className="font-medium text-charcoal-900">{employee.department}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Laptop className="w-4 h-4 text-champagne-600 shrink-0" />
            <div>
              <p className="text-xs text-stone-500">Currently Assigned Assets</p>
              <p className="font-semibold text-charcoal-900">{employee.assigned_assets_count}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Currently Assigned Assets */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center gap-2">
          <Laptop className="w-4 h-4 text-champagne-600" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
            Currently Assigned Assets ({employee.assets.length})
          </h3>
        </div>
        <div className="divide-y divide-stone-100">
          {employee.assets.length === 0 ? (
            <p className="p-6 text-xs text-stone-500">
              No IT assets are currently assigned to this employee.
            </p>
          ) : (
            employee.assets.map((asset) => (
              <Link
                key={asset.id}
                href={`/assets/${asset.id}`}
                className="px-6 py-3.5 flex items-center justify-between hover:bg-cream-50/60 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-charcoal-900">{asset.asset_name}</p>
                  <p className="text-xs text-stone-500">
                    {asset.asset_id} • {asset.category} • {asset.brand} {asset.model}
                  </p>
                </div>
                <StatusBadge label={asset.status} />
              </Link>
            ))
          )}
        </div>
      </div>

      {/* Full Asset Assignment History */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center gap-2">
          <History className="w-4 h-4 text-champagne-600" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
            Asset Assignment History ({employee.asset_history.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                <th className="py-3 px-5">Asset</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Assigned Date</th>
                <th className="py-3 px-5">Returned Date</th>
                <th className="py-3 px-5">Assigned / Returned By</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {employee.asset_history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-stone-500 text-xs">
                    No asset assignment history recorded for this employee.
                  </td>
                </tr>
              ) : (
                employee.asset_history.map((row) => (
                  <tr key={row.id} className="hover:bg-cream-50/60">
                    <td className="py-3 px-5">
                      <Link
                        href={`/assets/${row.asset_id}`}
                        className="font-medium text-charcoal-900 hover:text-champagne-700"
                      >
                        {row.asset_name}
                      </Link>
                      <p className="font-mono text-xs text-stone-500">{row.asset_code}</p>
                    </td>
                    <td className="py-3 px-5 text-xs text-stone-700">{row.category}</td>
                    <td className="py-3 px-5 text-xs text-stone-700">
                      {formatDate(row.assigned_at)}
                    </td>
                    <td className="py-3 px-5 text-xs text-stone-700">
                      {row.returned_at ? formatDate(row.returned_at) : "—"}
                    </td>
                    <td className="py-3 px-5 text-xs text-stone-600">
                      <div>In: {row.assigned_by}</div>
                      {row.returned_by && <div>Out: {row.returned_by}</div>}
                    </td>
                    <td className="py-3 px-5">
                      <StatusBadge label={row.is_active ? "Assigned" : "Available"} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
