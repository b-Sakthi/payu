"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Laptop,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { ReportsSummary } from "@/lib/types";

export default function ReportsPage() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getReportsSummary({
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      });
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report summary");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const dateParams = {
    start_date: startDate || undefined,
    end_date: endDate || undefined,
  };

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-champagne-600" />
                Start Date
              </span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-champagne-600" />
                End Date
              </span>
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="px-3 py-2 text-xs font-medium text-stone-600 border border-stone-200 rounded-md hover:bg-stone-50"
            >
              Clear Dates
            </button>
          )}
        </div>

        <p className="text-xs text-stone-500">
          All exports are generated dynamically from PostgreSQL records.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Live Preview Metrics */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-white border border-stone-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm">
            <p className="text-xs text-stone-500">Matching IT Assets</p>
            <p className="text-xl font-semibold text-charcoal-900 mt-1">{summary.total_assets}</p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Total Value: {formatINR(summary.total_asset_value)}
            </p>
          </div>
          <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm">
            <p className="text-xs text-stone-500">Matching Subscriptions</p>
            <p className="text-xl font-semibold text-charcoal-900 mt-1">
              {summary.total_subscriptions}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {summary.active_subscriptions} Active
            </p>
          </div>
          <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm">
            <p className="text-xs text-stone-500">Monthly Recurring Spend</p>
            <p className="text-xl font-semibold text-charcoal-900 mt-1">
              {formatINR(summary.monthly_subscription_spend)}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Annual: {formatINR(summary.annual_subscription_spend)}
            </p>
          </div>
          <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm">
            <p className="text-xs text-stone-500">Unused License Waste / Mo</p>
            <p className="text-xl font-semibold text-red-700 mt-1">
              {formatINR(summary.monthly_unused_license_cost)}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {summary.unused_licenses} unused seats
            </p>
          </div>
        </div>
      ) : null}

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* IT Asset Inventory Export */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="w-9 h-9 rounded bg-cream-100 border border-champagne-400/40 flex items-center justify-center mb-4">
              <Laptop className="w-4 h-4 text-champagne-700" />
            </div>
            <h2 className="text-base font-semibold text-charcoal-900">IT Asset Inventory Report</h2>
            <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
              Includes Asset ID, category, brand, model, serial number, purchase date, INR price,
              warranty expiry, status, assigned employee, and total capex summary.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
            <a
              href={api.getExportUrl("assets", "csv", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-champagne-400" />
              Export CSV
            </a>
            <a
              href={api.getExportUrl("assets", "pdf", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-champagne-700" />
              Export PDF
            </a>
          </div>
        </div>

        {/* Subscription Details Export */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="w-9 h-9 rounded bg-cream-100 border border-champagne-400/40 flex items-center justify-center mb-4">
              <CreditCard className="w-4 h-4 text-champagne-700" />
            </div>
            <h2 className="text-base font-semibold text-charcoal-900">
              Subscriptions & License Report
            </h2>
            <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
              Includes provider, billing cycle, cost, monthly & annual INR equivalents, renewal
              dates, license utilization percentages, and active totals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
            <a
              href={api.getExportUrl("subscriptions", "csv", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-champagne-400" />
              Export CSV
            </a>
            <a
              href={api.getExportUrl("subscriptions", "pdf", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-champagne-700" />
              Export PDF
            </a>
          </div>
        </div>

        {/* Expense Analytics Export */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="w-9 h-9 rounded bg-cream-100 border border-champagne-400/40 flex items-center justify-center mb-4">
              <IndianRupee className="w-4 h-4 text-champagne-700" />
            </div>
            <h2 className="text-base font-semibold text-charcoal-900">
              Monthly & Annual Expense Report
            </h2>
            <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
              Category-wise monthly and annual INR spend, active subscription counts, unused
              licenses, estimated monthly waste, and grand totals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
            <a
              href={api.getExportUrl("expenses", "csv", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-champagne-400" />
              Export CSV
            </a>
            <a
              href={api.getExportUrl("expenses", "pdf", dateParams)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50 transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-champagne-700" />
              Export PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
