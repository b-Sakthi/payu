"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, IndianRupee, KeyRound, TrendingDown } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import type { DashboardExpenses } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

export default function AnalyticsPage() {
  const [data, setData] = useState<DashboardExpenses | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardExpenses()
      .then(setData)
      .catch((err) => setError(err.message || "Failed to load expense analytics"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-6 text-xs text-stone-500">Loading expense analytics...</div>;
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-red-200 rounded-lg text-sm text-red-700">
        {error || "Unable to load expense analytics."}
      </div>
    );
  }

  const categoryChart = data.expenses_by_category.map((c) => ({
    category: c.category,
    monthly: parseFloat(c.monthly_cost),
    annual: parseFloat(c.annual_cost),
  }));

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Monthly Recurring Spend</span>
            <IndianRupee className="w-4 h-4 text-champagne-600" />
          </div>
          <p className="text-2xl font-semibold text-charcoal-900 mt-2">
            {formatINR(data.total_monthly_expenses)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Active subscriptions only</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Annual Recurring Spend</span>
            <IndianRupee className="w-4 h-4 text-charcoal-800" />
          </div>
          <p className="text-2xl font-semibold text-charcoal-900 mt-2">
            {formatINR(data.total_annual_expenses)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Normalized 12-month projection</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Unused Software Licenses</span>
            <KeyRound className="w-4 h-4 text-stone-600" />
          </div>
          <p className="text-2xl font-semibold text-charcoal-900 mt-2">
            {data.total_unused_licenses}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            {data.low_utilization_count} subscriptions below 50% utilization
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>Est. Monthly Unused Cost</span>
            <TrendingDown className="w-4 h-4 text-red-600" />
          </div>
          <p className="text-2xl font-semibold text-red-700 mt-2">
            {formatINR(data.estimated_monthly_unused_license_cost)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Reclaimable SaaS waste</p>
        </div>
      </div>

      {/* Category Expense Chart & Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-charcoal-900 mb-1">
            Monthly Spend by Category (INR)
          </h2>
          <p className="text-xs text-stone-500 mb-4">
            Excludes Expired and Cancelled subscriptions
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryChart}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#57534E" }}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={135}
                  tick={{ fontSize: 11, fill: "#44403C" }}
                />
                <Tooltip
                  formatter={(v: number) => [formatINR(v), "Monthly Spend"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E7E5E4",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="monthly" fill="#C5A059" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50">
            <h2 className="text-sm font-semibold text-charcoal-900">
              Expense Breakdown by Category
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Active</th>
                  <th className="py-3 px-4 text-right">Monthly (₹)</th>
                  <th className="py-3 px-4 text-right">Annual (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {data.expenses_by_category.map((row) => (
                  <tr key={row.category} className="hover:bg-cream-50/60">
                    <td className="py-3 px-4 font-medium text-charcoal-900">{row.category}</td>
                    <td className="py-3 px-4 text-stone-600">{row.subscription_count}</td>
                    <td className="py-3 px-4 text-right font-medium text-charcoal-900">
                      {formatINR(row.monthly_cost)}
                    </td>
                    <td className="py-3 px-4 text-right text-stone-700">
                      {formatINR(row.annual_cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* License Utilization Table */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-charcoal-900">
              Software License Utilization & Waste Analysis
            </h2>
            <p className="text-xs text-stone-500">
              Subscriptions with utilization below 50% are flagged for license reclamation
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                <th className="py-3 px-4">Subscription</th>
                <th className="py-3 px-4">Used / Total</th>
                <th className="py-3 px-4">Unused Seats</th>
                <th className="py-3 px-4">Utilization</th>
                <th className="py-3 px-4 text-right">Est. Monthly Unused Cost</th>
                <th className="py-3 px-4">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {data.license_utilization.map((item) => (
                <tr
                  key={item.id}
                  className={item.low_utilization ? "bg-red-50/30" : "hover:bg-cream-50/60"}
                >
                  <td className="py-3 px-4">
                    <Link
                      href={`/subscriptions/${item.id}`}
                      className="font-medium text-charcoal-900 hover:text-champagne-700"
                    >
                      {item.subscription_name}
                    </Link>
                    <p className="text-xs text-stone-500">{item.service_provider}</p>
                  </td>
                  <td className="py-3 px-4 text-stone-700">
                    {item.used_licenses} / {item.total_licenses}
                  </td>
                  <td className="py-3 px-4 font-medium text-charcoal-900">
                    {item.unused_licenses}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.low_utilization ? "bg-red-600" : "bg-charcoal-900"
                          }`}
                          style={{
                            width: `${Math.min(100, parseFloat(item.utilization_pct))}%`,
                          }}
                        />
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          item.low_utilization ? "text-red-700" : "text-charcoal-900"
                        }`}
                      >
                        {item.utilization_pct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-medium text-charcoal-900">
                    {formatINR(item.monthly_unused_cost)}
                  </td>
                  <td className="py-3 px-4">
                    {item.low_utilization ? (
                      <StatusBadge label="Low Utilization" />
                    ) : (
                      <StatusBadge label="Active" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
