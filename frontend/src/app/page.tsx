"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  KeyRound,
  Laptop,
  PackageCheck,
  ShieldAlert,
  TrendingDown,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatINRCompact } from "@/lib/format";
import type { DashboardExpenses, DashboardSummary, UpcomingRenewals } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";

const CHART_COLORS = [
  "#1C1917",
  "#C5A059",
  "#57534E",
  "#A8833D",
  "#78716C",
  "#D4B475",
  "#44403C",
];

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ElementType;
  accent?: "default" | "gold" | "warning" | "danger";
}

function KpiCard({ title, value, subtitle, icon: Icon, accent = "default" }: KpiCardProps) {
  const accentRing =
    accent === "gold"
      ? "bg-cream-100 text-champagne-700 border-champagne-400/40"
      : accent === "warning"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : accent === "danger"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-stone-100 text-charcoal-800 border-stone-200";

  return (
    <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-stone-500 leading-snug">{title}</span>
        <div className={`p-1.5 rounded border ${accentRing} shrink-0`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="mt-3">
        <p className="text-xl font-semibold text-charcoal-900 tracking-tight">{value}</p>
        {subtitle && <p className="text-[11px] text-stone-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [expenses, setExpenses] = useState<DashboardExpenses | null>(null);
  const [upcoming, setUpcoming] = useState<UpcomingRenewals | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.getDashboardSummary(),
      api.getDashboardExpenses(),
      api.getUpcomingRenewals(30),
    ])
      .then(([sumData, expData, upData]) => {
        setSummary(sumData);
        setExpenses(expData);
        setUpcoming(upData);
      })
      .catch((err) => setError(err.message || "Failed to load dashboard data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-stone-200 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary || !expenses || !upcoming) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6 text-sm text-red-700">
        Unable to load dashboard metrics: {error || "Unknown error"}. Ensure the FastAPI backend is running.
      </div>
    );
  }

  const categoryExpenseChartData = expenses.expenses_by_category.map((c) => ({
    name: c.category,
    monthly: parseFloat(c.monthly_cost),
  }));

  const licenseUtilChartData = expenses.license_utilization.map((u) => ({
    name: u.subscription_name.length > 18
      ? u.subscription_name.slice(0, 18) + "…"
      : u.subscription_name,
    utilization: parseFloat(u.utilization_pct),
    low: u.low_utilization,
  }));

  return (
    <div className="space-y-6">
      {/* 12 Dynamic Summary Cards */}
      <section>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Total IT Assets"
            value={summary.total_assets}
            subtitle={`${summary.retired_assets} retired`}
            icon={Laptop}
          />
          <KpiCard
            title="Assigned Assets"
            value={summary.assigned_assets}
            subtitle="Currently issued to staff"
            icon={PackageCheck}
            accent="gold"
          />
          <KpiCard
            title="Available Assets"
            value={summary.available_assets}
            subtitle="Ready for assignment"
            icon={CheckCircle2}
          />
          <KpiCard
            title="Assets Under Maintenance"
            value={summary.assets_under_maintenance}
            subtitle="In repair or servicing"
            icon={Wrench}
            accent={summary.assets_under_maintenance > 0 ? "warning" : "default"}
          />

          <KpiCard
            title="Total Asset Purchase Value"
            value={formatINRCompact(summary.total_asset_purchase_value)}
            subtitle="Gross hardware capex"
            icon={IndianRupee}
            accent="gold"
          />
          <KpiCard
            title="Active Subscriptions"
            value={summary.active_subscriptions}
            subtitle="Recurring SaaS & cloud"
            icon={CreditCard}
          />
          <KpiCard
            title="Monthly Subscription Expenses"
            value={formatINR(summary.monthly_subscription_expenses)}
            subtitle="Normalized monthly spend"
            icon={IndianRupee}
            accent="gold"
          />
          <KpiCard
            title="Annual Subscription Expenses"
            value={formatINRCompact(summary.annual_subscription_expenses)}
            subtitle="Projected 12-month spend"
            icon={IndianRupee}
          />

          <KpiCard
            title="Renewals Within 30 Days"
            value={summary.renewals_within_30_days}
            subtitle="Upcoming billing cycles"
            icon={CalendarClock}
            accent={summary.renewals_within_30_days > 0 ? "warning" : "default"}
          />
          <KpiCard
            title="Warranties Expiring Within 30 Days"
            value={summary.warranties_expiring_within_30_days}
            subtitle="Hardware support alerts"
            icon={ShieldAlert}
            accent={summary.warranties_expiring_within_30_days > 0 ? "warning" : "default"}
          />
          <KpiCard
            title="Unused Software Licenses"
            value={summary.unused_software_licenses}
            subtitle="Unallocated active seats"
            icon={KeyRound}
          />
          <KpiCard
            title="Est. Monthly Unused License Cost"
            value={formatINR(summary.estimated_monthly_unused_license_cost)}
            subtitle="Potential monthly savings"
            icon={TrendingDown}
            accent={parseFloat(summary.estimated_monthly_unused_license_cost) > 0 ? "danger" : "default"}
          />
        </div>
      </section>

      {/* 4 Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: IT Asset Distribution by Category */}
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-charcoal-900">
                IT Asset Distribution by Category
              </h2>
              <p className="text-xs text-stone-500">Inventory breakdown across hardware types</p>
            </div>
            <Link
              href="/assets"
              className="text-xs font-medium text-champagne-700 hover:underline flex items-center gap-0.5"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary.asset_distribution_by_category}
                margin={{ top: 8, right: 12, left: -16, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#57534E" }}
                  axisLine={{ stroke: "#E7E5E4" }}
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#57534E" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E7E5E4",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" name="Assets" fill="#1C1917" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: IT Asset Distribution by Status */}
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-charcoal-900">
              IT Asset Distribution by Status
            </h2>
            <p className="text-xs text-stone-500">Allocation & lifecycle state</p>
          </div>
          <div className="h-64 flex flex-col sm:flex-row items-center">
            <div className="w-full sm:w-3/5 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.asset_distribution_by_status}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {summary.asset_distribution_by_status.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E7E5E4",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-2/5 space-y-2 px-2">
              {summary.asset_distribution_by_status.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-stone-700">{item.name}</span>
                  </div>
                  <span className="font-semibold text-charcoal-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 3: Subscription Expenses by Category */}
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-charcoal-900">
                Subscription Expenses by Category (Monthly ₹)
              </h2>
              <p className="text-xs text-stone-500">Active subscriptions only</p>
            </div>
            <Link
              href="/analytics"
              className="text-xs font-medium text-champagne-700 hover:underline flex items-center gap-0.5"
            >
              Analytics <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryExpenseChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#57534E" }}
                  axisLine={{ stroke: "#E7E5E4" }}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: "#44403C" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number) => [formatINR(val), "Monthly Spend"]}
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

        {/* Chart 4: Software License Utilization */}
        <div className="bg-white border border-stone-200 rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-charcoal-900">
                Software License Utilization (%)
              </h2>
              <p className="text-xs text-stone-500">Below 50% highlighted for seat optimization</p>
            </div>
            <Link
              href="/subscriptions"
              className="text-xs font-medium text-champagne-700 hover:underline flex items-center gap-0.5"
            >
              Manage <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={licenseUtilChartData}
                margin={{ top: 8, right: 12, left: -16, bottom: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: "#57534E" }}
                  axisLine={{ stroke: "#E7E5E4" }}
                  tickLine={false}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "#57534E" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  formatter={(val: number) => [`${val}%`, "Utilization"]}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E7E5E4",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="utilization" radius={[4, 4, 0, 0]}>
                  {licenseUtilChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.low ? "#DC2626" : "#1C1917"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Additional Sections: Upcoming Renewals, Expiring Warranties, Recently Added Assets, Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Subscription Renewals */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-charcoal-900">
                Subscription Renewal Alerts
              </h2>
              <p className="text-[11px] text-stone-500">
                7d: {upcoming.expiring_7_days.length} • 15d: {upcoming.expiring_15_days.length} • 30d: {upcoming.expiring_30_days.length} • Expired: {upcoming.expired_subscriptions.length}
              </p>
            </div>
            <Link href="/subscriptions" className="text-xs text-champagne-700 font-medium hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-stone-100">
            {upcoming.expired_subscriptions.map((sub) => (
              <Link
                key={`exp-${sub.id}`}
                href={`/subscriptions/${sub.id}`}
                className="px-5 py-3 flex items-center justify-between bg-red-50/40 hover:bg-red-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-red-900 truncate">
                    {sub.subscription_name}
                  </p>
                  <p className="text-xs text-red-700">
                    Expired ({Math.abs(sub.days_remaining)}d ago) • {sub.service_provider}
                  </p>
                </div>
                <StatusBadge label="Expired" />
              </Link>
            ))}
            {upcoming.upcoming_subscriptions.length === 0 && upcoming.expired_subscriptions.length === 0 ? (
              <p className="p-5 text-xs text-stone-500">No subscriptions renewing within 30 days.</p>
            ) : (
              upcoming.upcoming_subscriptions.map((sub) => (
                <Link
                  key={sub.id}
                  href={`/subscriptions/${sub.id}`}
                  className="px-5 py-3 flex items-center justify-between hover:bg-cream-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-charcoal-900 truncate">
                      {sub.subscription_name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {sub.service_provider} • {sub.billing_cycle}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-sm font-semibold text-charcoal-900">
                      {formatINR(sub.subscription_cost)}
                    </p>
                    <p
                      className={`text-[11px] font-medium ${
                        sub.days_remaining <= 7 ? "text-red-700" : "text-amber-700"
                      }`}
                    >
                      {sub.days_remaining}d left ({formatDate(sub.next_renewal_date)})
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Warranty Expirations */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-charcoal-900">
              Upcoming Warranty Expirations (30 Days)
            </h2>
            <Link href="/assets" className="text-xs text-champagne-700 font-medium hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-stone-100">
            {upcoming.expiring_warranties.length === 0 ? (
              <p className="p-5 text-xs text-stone-500">No asset warranties expiring within 30 days.</p>
            ) : (
              upcoming.expiring_warranties.map((asset) => (
                <Link
                  key={asset.id}
                  href={`/assets/${asset.id}`}
                  className="px-5 py-3 flex items-center justify-between hover:bg-cream-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-charcoal-900 truncate">
                      {asset.asset_name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {asset.asset_id} • {asset.brand} {asset.model}
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {formatDate(asset.warranty_expiry_date)}
                    </span>
                    <p className="text-[11px] text-stone-500 mt-0.5">{asset.status}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recently Added Assets */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-charcoal-900">Recently Added Assets</h2>
            <Link href="/assets" className="text-xs text-champagne-700 font-medium hover:underline">
              Inventory
            </Link>
          </div>
          <div className="divide-y divide-stone-100">
            {summary.recently_added_assets.map((asset) => (
              <Link
                key={asset.id}
                href={`/assets/${asset.id}`}
                className="px-5 py-3 flex items-center justify-between hover:bg-cream-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-charcoal-900 truncate">
                    {asset.asset_name}
                  </p>
                  <p className="text-xs text-stone-500">
                    {asset.asset_id} • {asset.category} • {formatINR(asset.purchase_price)}
                  </p>
                </div>
                <StatusBadge label={asset.status} />
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50">
            <h2 className="text-sm font-semibold text-charcoal-900">Recent Activity</h2>
          </div>
          <div className="divide-y divide-stone-100">
            {summary.recent_activity.length === 0 ? (
              <p className="p-5 text-xs text-stone-500">No recent activity recorded.</p>
            ) : (
              summary.recent_activity.map((log) => (
                <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-charcoal-900 leading-relaxed">{log.description}</p>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      {log.action} • {formatDate(log.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
