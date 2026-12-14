"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CreditCard, Plus, RefreshCw, Search } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type {
  BillingCycle,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";

const SUB_CATEGORIES: SubscriptionCategory[] = [
  "Productivity Software",
  "Cloud Infrastructure",
  "Artificial Intelligence",
  "Developer Tools",
  "Security",
  "Domain and Hosting",
  "Communication",
  "Other",
];

const BILLING_CYCLES: BillingCycle[] = ["Monthly", "Quarterly", "Half-Yearly", "Yearly"];
const STATUSES: SubscriptionStatus[] = ["Active", "Expired", "Cancelled"];

function SubscriptionsContent() {
  const searchParams = useSearchParams();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState("");
  const [billingCycle, setBillingCycle] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [renewalStatus, setRenewalStatus] = useState(searchParams.get("renewal_status") || "");
  const [lowUtilOnly, setLowUtilOnly] = useState(false);
  const [alertCounts, setAlertCounts] = useState({ d7: 0, d15: 0, d30: 0, expired: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    subscription_name: "",
    service_provider: "",
    category: "Productivity Software" as SubscriptionCategory,
    subscription_cost: "",
    billing_cycle: "Monthly" as BillingCycle,
    start_date: new Date().toISOString().slice(0, 10),
    next_renewal_date: "",
    total_licenses: "10",
    used_licenses: "5",
    status: "Active" as SubscriptionStatus,
    auto_renewal: true,
    notes: "",
  });

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, alerts] = await Promise.all([
        api.listSubscriptions({
          search: search || undefined,
          category: category || undefined,
          billing_cycle: billingCycle || undefined,
          status: statusFilter || undefined,
          renewal_status: renewalStatus || undefined,
          low_utilization: lowUtilOnly ? true : undefined,
          page_size: 100,
        }),
        api.getUpcomingRenewals(30),
      ]);
      setSubscriptions(res.items);
      setTotal(res.total);
      setAlertCounts({
        d7: alerts.expiring_7_days.length,
        d15: alerts.expiring_15_days.length,
        d30: alerts.expiring_30_days.length,
        expired: alerts.expired_subscriptions.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscriptions");
    } finally {
      setLoading(false);
    }
  }, [search, category, billingCycle, statusFilter, renewalStatus, lowUtilOnly]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createSubscription({
        ...form,
        subscription_cost: parseFloat(form.subscription_cost),
        total_licenses: parseInt(form.total_licenses, 10),
        used_licenses: parseInt(form.used_licenses, 10),
        notes: form.notes || null,
      });
      setCreateOpen(false);
      await loadSubscriptions();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create subscription");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenew = async (id: number) => {
    try {
      await api.renewSubscription(id);
      await loadSubscriptions();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to renew subscription");
    }
  };

  return (
    <div className="space-y-5">
      {/* Renewal Alert Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setRenewalStatus(renewalStatus === "expiring_7" ? "" : "expiring_7")}
          className={`p-3 rounded-lg border text-left transition-colors ${
            renewalStatus === "expiring_7"
              ? "bg-red-50 border-red-300"
              : "bg-white border-stone-200 hover:bg-cream-50"
          }`}
        >
          <p className="text-[11px] font-medium text-stone-500">Expiring in 7 Days</p>
          <p className="text-lg font-semibold text-red-700 mt-0.5">{alertCounts.d7}</p>
        </button>
        <button
          onClick={() => setRenewalStatus(renewalStatus === "expiring_15" ? "" : "expiring_15")}
          className={`p-3 rounded-lg border text-left transition-colors ${
            renewalStatus === "expiring_15"
              ? "bg-amber-50 border-amber-300"
              : "bg-white border-stone-200 hover:bg-cream-50"
          }`}
        >
          <p className="text-[11px] font-medium text-stone-500">Expiring in 15 Days</p>
          <p className="text-lg font-semibold text-amber-700 mt-0.5">{alertCounts.d15}</p>
        </button>
        <button
          onClick={() => setRenewalStatus(renewalStatus === "expiring_30" ? "" : "expiring_30")}
          className={`p-3 rounded-lg border text-left transition-colors ${
            renewalStatus === "expiring_30"
              ? "bg-cream-100 border-champagne-500"
              : "bg-white border-stone-200 hover:bg-cream-50"
          }`}
        >
          <p className="text-[11px] font-medium text-stone-500">Expiring in 30 Days</p>
          <p className="text-lg font-semibold text-charcoal-900 mt-0.5">{alertCounts.d30}</p>
        </button>
        <button
          onClick={() => setRenewalStatus(renewalStatus === "expired" ? "" : "expired")}
          className={`p-3 rounded-lg border text-left transition-colors ${
            renewalStatus === "expired"
              ? "bg-red-50 border-red-300"
              : "bg-white border-stone-200 hover:bg-cream-50"
          }`}
        >
          <p className="text-[11px] font-medium text-stone-500">Expired Subscriptions</p>
          <p className="text-lg font-semibold text-red-700 mt-0.5">{alertCounts.expired}</p>
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscription or vendor..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500 focus:bg-white"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Categories</option>
            {SUB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={billingCycle}
            onChange={(e) => setBillingCycle(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Cycles</option>
            {BILLING_CYCLES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={renewalStatus}
            onChange={(e) => setRenewalStatus(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Renewal Windows</option>
            <option value="expiring_7">Within 7 Days</option>
            <option value="expiring_15">Within 15 Days</option>
            <option value="expiring_30">Within 30 Days</option>
            <option value="expired">Expired</option>
            <option value="ok">Healthy (&gt; 30 Days)</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={lowUtilOnly}
              onChange={(e) => setLowUtilOnly(e.target.checked)}
              className="rounded border-stone-300 text-charcoal-900 focus:ring-champagne-500"
            />
            Utilization &lt; 50%
          </label>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-charcoal-900 text-white hover:bg-charcoal-800 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-champagne-400" />
          Add Subscription
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-200 bg-cream-50 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-champagne-600" />
          <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
            Subscriptions ({total})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                <th className="py-3 px-4">Subscription</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Cost / Cycle</th>
                <th className="py-3 px-4">Monthly Eq.</th>
                <th className="py-3 px-4">Next Renewal</th>
                <th className="py-3 px-4">License Utilization</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400 text-xs">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-500 text-xs">
                    No subscriptions match your current filters.
                  </td>
                </tr>
              ) : (
                subscriptions.map((sub) => (
                  <tr
                    key={sub.id}
                    className={`hover:bg-cream-50/60 transition-colors ${
                      sub.low_utilization && sub.status === "Active" ? "bg-red-50/30" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <Link
                        href={`/subscriptions/${sub.id}`}
                        className="font-medium text-charcoal-900 hover:text-champagne-700"
                      >
                        {sub.subscription_name}
                      </Link>
                      <p className="text-xs text-stone-500">{sub.service_provider}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-700">{sub.category}</td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-charcoal-900">
                        {formatINR(sub.subscription_cost)}
                      </span>
                      <span className="block text-[11px] text-stone-500">
                        {sub.billing_cycle}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-stone-700">
                      {formatINR(sub.monthly_equivalent_cost)}/mo
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          sub.renewal_alert_level === "expired" || sub.renewal_alert_level === "expiring_7"
                            ? "text-red-700 font-semibold"
                            : sub.renewing_soon
                            ? "text-amber-700 font-medium"
                            : "text-stone-700"
                        }
                      >
                        {formatDate(sub.next_renewal_date)}
                      </span>
                      <span className="block text-[11px] text-stone-500">
                        {sub.days_remaining < 0
                          ? `Overdue ${Math.abs(sub.days_remaining)}d`
                          : `${sub.days_remaining}d remaining`}{" "}
                        • Auto: {sub.auto_renewal ? "On" : "Off"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              sub.low_utilization ? "bg-red-600" : "bg-charcoal-900"
                            }`}
                            style={{ width: `${Math.min(100, parseFloat(sub.license_utilization_pct))}%` }}
                          />
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            sub.low_utilization ? "text-red-700" : "text-charcoal-900"
                          }`}
                        >
                          {sub.used_licenses}/{sub.total_licenses} ({sub.license_utilization_pct}%)
                        </span>
                        {sub.low_utilization && sub.status === "Active" && (
                          <span title="Utilization below 50%">
                            <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={sub.status} />
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {sub.status !== "Cancelled" && (
                        <button
                          onClick={() => handleRenew(sub.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-cream-100 text-champagne-700 border border-champagne-400/40 rounded hover:bg-champagne-400/20 transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Renew
                        </button>
                      )}
                      <Link
                        href={`/subscriptions/${sub.id}`}
                        className="inline-flex items-center px-2.5 py-1 text-xs font-medium text-charcoal-800 border border-stone-200 rounded hover:bg-cream-50 transition-colors"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Subscription Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Software or Cloud Subscription"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Subscription Name *
              </label>
              <input
                type="text"
                required
                value={form.subscription_name}
                onChange={(e) => setForm({ ...form, subscription_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. Datadog Pro"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Service Provider *
              </label>
              <input
                type="text"
                required
                value={form.service_provider}
                onChange={(e) => setForm({ ...form, service_provider: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. Datadog"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as SubscriptionCategory })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                {SUB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Billing Cycle *
              </label>
              <select
                value={form.billing_cycle}
                onChange={(e) =>
                  setForm({ ...form, billing_cycle: e.target.value as BillingCycle })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                {BILLING_CYCLES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Subscription Cost (INR ₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.subscription_cost}
                onChange={(e) => setForm({ ...form, subscription_cost: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. 45000.00"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Status *</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as SubscriptionStatus })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Next Renewal Date *
              </label>
              <input
                type="date"
                required
                value={form.next_renewal_date}
                onChange={(e) => setForm({ ...form, next_renewal_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Total Licenses *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.total_licenses}
                onChange={(e) => setForm({ ...form, total_licenses: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Used Licenses *
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.used_licenses}
                onChange={(e) => setForm({ ...form, used_licenses: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.auto_renewal}
              onChange={(e) => setForm({ ...form, auto_renewal: e.target.checked })}
              className="rounded border-stone-300 text-charcoal-900 focus:ring-champagne-500"
            />
            Enable Auto-Renewal
          </label>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Subscription"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function SubscriptionsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-stone-500">Loading subscriptions...</div>}>
      <SubscriptionsContent />
    </Suspense>
  );
}
