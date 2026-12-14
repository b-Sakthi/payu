"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Edit2, RefreshCw } from "lucide-react";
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

export default function SubscriptionDetailPage() {
  const params = useParams();
  const subId = Number(params.id);

  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editForm, setEditForm] = useState({
    subscription_name: "",
    service_provider: "",
    category: "Productivity Software" as SubscriptionCategory,
    subscription_cost: "",
    billing_cycle: "Monthly" as BillingCycle,
    start_date: "",
    next_renewal_date: "",
    total_licenses: "1",
    used_licenses: "0",
    status: "Active" as SubscriptionStatus,
    auto_renewal: true,
    notes: "",
  });

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSubscription(subId);
      setSub(data);
      setEditForm({
        subscription_name: data.subscription_name,
        service_provider: data.service_provider,
        category: data.category,
        subscription_cost: data.subscription_cost,
        billing_cycle: data.billing_cycle,
        start_date: data.start_date,
        next_renewal_date: data.next_renewal_date,
        total_licenses: String(data.total_licenses),
        used_licenses: String(data.used_licenses),
        status: data.status,
        auto_renewal: data.auto_renewal,
        notes: data.notes || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription not found");
    } finally {
      setLoading(false);
    }
  }, [subId]);

  useEffect(() => {
    if (!Number.isNaN(subId)) {
      loadSubscription();
    }
  }, [subId, loadSubscription]);

  const handleRenew = async () => {
    setActionError(null);
    try {
      await api.renewSubscription(subId);
      await loadSubscription();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to renew subscription");
    }
  };

  const handleToggleAutoRenew = async () => {
    if (!sub) return;
    setActionError(null);
    try {
      await api.updateSubscription(subId, { auto_renewal: !sub.auto_renewal });
      await loadSubscription();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update auto-renewal");
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError(null);
    try {
      await api.updateSubscription(subId, {
        ...editForm,
        subscription_cost: parseFloat(editForm.subscription_cost),
        total_licenses: parseInt(editForm.total_licenses, 10),
        used_licenses: parseInt(editForm.used_licenses, 10),
        notes: editForm.notes || null,
      });
      setEditOpen(false);
      await loadSubscription();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update subscription");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-xs text-stone-500">Loading subscription details...</div>;
  }

  if (error || !sub) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6 text-sm text-red-700 space-y-3">
        <p>{error || "Subscription not found."}</p>
        <Link href="/subscriptions" className="text-xs font-medium underline text-charcoal-900">
          Back to Subscriptions
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/subscriptions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-charcoal-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Subscriptions
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {sub.status !== "Cancelled" && (
            <button
              onClick={handleRenew}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800"
            >
              <RefreshCw className="w-3.5 h-3.5 text-champagne-400" />
              Renew Now ({sub.billing_cycle})
            </button>
          )}
          <button
            onClick={handleToggleAutoRenew}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50"
          >
            Auto-Renewal: {sub.auto_renewal ? "Enabled" : "Disabled"}
          </button>
          <button
            onClick={() => {
              setActionError(null);
              setEditOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Subscription
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {actionError}
        </div>
      )}

      {sub.low_utilization && sub.status === "Active" && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-xs text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>
            <strong>Low License Utilization ({sub.license_utilization_pct}%):</strong>{" "}
            {sub.unused_licenses} of {sub.total_licenses} seats are unused, representing{" "}
            <strong>{formatINR(sub.monthly_unused_license_cost)}/month</strong> in potential savings.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
            <div>
              <span className="text-xs text-stone-500">{sub.service_provider}</span>
              <h2 className="text-base font-semibold text-charcoal-900">
                {sub.subscription_name}
              </h2>
            </div>
            <StatusBadge label={sub.status} />
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-6 text-sm">
            <div>
              <p className="text-xs text-stone-500">Category</p>
              <p className="font-medium text-charcoal-900 mt-0.5">{sub.category}</p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Billing Cycle & Cost</p>
              <p className="font-semibold text-charcoal-900 mt-0.5">
                {formatINR(sub.subscription_cost)} / {sub.billing_cycle}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Start Date</p>
              <p className="font-medium text-charcoal-900 mt-0.5">{formatDate(sub.start_date)}</p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Next Renewal Date</p>
              <p className="font-medium text-charcoal-900 mt-0.5">
                {formatDate(sub.next_renewal_date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Auto-Renewal</p>
              <p className="font-medium text-charcoal-900 mt-0.5">
                {sub.auto_renewal ? "Yes (Automatic)" : "No (Manual Approval)"}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">License Allocation</p>
              <p className="font-medium text-charcoal-900 mt-0.5">
                {sub.used_licenses} used / {sub.total_licenses} total ({sub.unused_licenses} unused)
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-stone-500">Additional Notes</p>
              <p className="text-stone-700 mt-1 text-sm leading-relaxed">
                {sub.notes || "No additional notes recorded."}
              </p>
            </div>
          </div>
        </div>

        {/* Financial Breakdown Card */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden h-fit">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
              INR Cost & Utilization
            </h3>
          </div>
          <div className="p-5 space-y-4 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-xs text-stone-500">Monthly Equivalent</span>
              <span className="font-semibold text-charcoal-900">
                {formatINR(sub.monthly_equivalent_cost)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-stone-500">Annual Equivalent</span>
              <span className="font-semibold text-charcoal-900">
                {formatINR(sub.annual_equivalent_cost)}
              </span>
            </div>
            <div className="pt-3 border-t border-stone-100">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-xs text-stone-500">License Utilization</span>
                <span
                  className={`text-xs font-semibold ${
                    sub.low_utilization ? "text-red-700" : "text-charcoal-900"
                  }`}
                >
                  {sub.license_utilization_pct}%
                </span>
              </div>
              <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    sub.low_utilization ? "bg-red-600" : "bg-champagne-600"
                  }`}
                  style={{ width: `${Math.min(100, parseFloat(sub.license_utilization_pct))}%` }}
                />
              </div>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-xs text-stone-500">Est. Monthly Unused Cost</span>
              <span className="font-semibold text-red-700">
                {formatINR(sub.monthly_unused_license_cost)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Subscription"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          {actionError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {actionError}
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
                value={editForm.subscription_name}
                onChange={(e) =>
                  setEditForm({ ...editForm, subscription_name: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Service Provider *
              </label>
              <input
                type="text"
                required
                value={editForm.service_provider}
                onChange={(e) =>
                  setEditForm({ ...editForm, service_provider: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Category *</label>
              <select
                value={editForm.category}
                onChange={(e) =>
                  setEditForm({ ...editForm, category: e.target.value as SubscriptionCategory })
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
                value={editForm.billing_cycle}
                onChange={(e) =>
                  setEditForm({ ...editForm, billing_cycle: e.target.value as BillingCycle })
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
                Cost (INR ₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={editForm.subscription_cost}
                onChange={(e) =>
                  setEditForm({ ...editForm, subscription_cost: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Status *</label>
              <select
                value={editForm.status}
                onChange={(e) =>
                  setEditForm({ ...editForm, status: e.target.value as SubscriptionStatus })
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
              <label className="block text-xs font-medium text-stone-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={editForm.start_date}
                onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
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
                value={editForm.next_renewal_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, next_renewal_date: e.target.value })
                }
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
                value={editForm.total_licenses}
                onChange={(e) => setEditForm({ ...editForm, total_licenses: e.target.value })}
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
                value={editForm.used_licenses}
                onChange={(e) => setEditForm({ ...editForm, used_licenses: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={editForm.auto_renewal}
              onChange={(e) => setEditForm({ ...editForm, auto_renewal: e.target.checked })}
              className="rounded border-stone-300 text-charcoal-900 focus:ring-champagne-500"
            />
            Enable Auto-Renewal
          </label>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
