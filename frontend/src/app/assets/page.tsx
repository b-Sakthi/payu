"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, Laptop, Plus, Search, UserPlus, UserMinus } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { Asset, AssetCategory, Employee } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";

const CATEGORIES: AssetCategory[] = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

const STATUSES = ["Available", "Assigned", "Under Maintenance", "Retired"];

function AssetsContent() {
  const searchParams = useSearchParams();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [total, setTotal] = useState(0);
  const [activeEmployees, setActiveEmployees] = useState<Employee[]>([]);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [assignAsset, setAssignAsset] = useState<Asset | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    asset_name: "",
    asset_id: "",
    category: "Laptop" as AssetCategory,
    brand: "",
    model: "",
    serial_number: "",
    purchase_date: new Date().toISOString().slice(0, 10),
    purchase_price: "",
    warranty_expiry_date: "",
    notes: "",
  });

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listAssets({
        search: search || undefined,
        category: category || undefined,
        status: statusFilter || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        page_size: 100,
      });
      setAssets(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assets");
    } finally {
      setLoading(false);
    }
  }, [search, category, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  useEffect(() => {
    api
      .listEmployees({ employment_status: "Active", page_size: 100 })
      .then((res) => setActiveEmployees(res.items))
      .catch(() => setActiveEmployees([]));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createAsset({
        ...form,
        purchase_price: parseFloat(form.purchase_price),
        notes: form.notes || null,
      });
      setCreateOpen(false);
      setForm({
        asset_name: "",
        asset_id: "",
        category: "Laptop",
        brand: "",
        model: "",
        serial_number: "",
        purchase_date: new Date().toISOString().slice(0, 10),
        purchase_price: "",
        warranty_expiry_date: "",
        notes: "",
      });
      await loadAssets();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to create asset");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignAsset || !selectedEmpId) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await api.assignAsset(assignAsset.id, parseInt(selectedEmpId, 10));
      setAssignAsset(null);
      setSelectedEmpId("");
      await loadAssets();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to assign asset");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async (assetId: number) => {
    try {
      await api.unassignAsset(assetId);
      await loadAssets();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to unassign asset");
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, serial, brand..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500 focus:bg-white"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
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
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [col, dir] = e.target.value.split(":");
              setSortBy(col);
              setSortOrder(dir);
            }}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="created_at:desc">Newest First</option>
            <option value="purchase_price:desc">Price: High to Low</option>
            <option value="purchase_price:asc">Price: Low to High</option>
            <option value="warranty_expiry_date:asc">Warranty Expiring First</option>
            <option value="asset_name:asc">Name: A to Z</option>
          </select>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-charcoal-900 text-white hover:bg-charcoal-800 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-champagne-400" />
          Add IT Asset
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Assets Table */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-200 bg-cream-50 flex items-center gap-2">
          <Laptop className="w-4 h-4 text-champagne-600" />
          <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
            IT Assets ({total})
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                <th className="py-3 px-4">Asset ID</th>
                <th className="py-3 px-4">Asset</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Price (INR)</th>
                <th className="py-3 px-4">Warranty Expiry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-400 text-xs">
                    Loading IT assets...
                  </td>
                </tr>
              ) : assets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-stone-500 text-xs">
                    No assets match your current filters.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-cream-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-stone-700">
                      <Link href={`/assets/${asset.id}`} className="hover:underline text-charcoal-900 font-medium">
                        {asset.asset_id}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <Link href={`/assets/${asset.id}`} className="font-medium text-charcoal-900 hover:text-champagne-700">
                        {asset.asset_name}
                      </Link>
                      <p className="text-xs text-stone-500">
                        {asset.brand} {asset.model}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-stone-700 text-xs">{asset.category}</td>
                    <td className="py-3 px-4 font-medium text-charcoal-900">
                      {formatINR(asset.purchase_price)}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          asset.warranty_expiring_soon
                            ? "text-amber-700 font-medium inline-flex items-center gap-1"
                            : "text-stone-600"
                        }
                      >
                        {asset.warranty_expiring_soon && <AlertTriangle className="w-3.5 h-3.5" />}
                        {formatDate(asset.warranty_expiry_date)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={asset.status} />
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-700">
                      {asset.assigned_employee ? (
                        <div>
                          <span className="font-medium text-charcoal-900">
                            {asset.assigned_employee.employee_name}
                          </span>
                          <span className="block text-[11px] text-stone-500">
                            {asset.assigned_employee.department}
                          </span>
                        </div>
                      ) : (
                        <span className="text-stone-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      {asset.status === "Available" && (
                        <button
                          onClick={() => {
                            setFormError(null);
                            setSelectedEmpId(activeEmployees[0]?.id ? String(activeEmployees[0].id) : "");
                            setAssignAsset(asset);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-cream-100 text-champagne-700 border border-champagne-400/40 rounded hover:bg-champagne-400/20 transition-colors"
                        >
                          <UserPlus className="w-3 h-3" />
                          Assign
                        </button>
                      )}
                      {asset.status === "Assigned" && (
                        <button
                          onClick={() => handleUnassign(asset.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 border border-stone-200 rounded hover:bg-stone-100 transition-colors"
                        >
                          <UserMinus className="w-3 h-3" />
                          Unassign
                        </button>
                      )}
                      <Link
                        href={`/assets/${asset.id}`}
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

      {/* Create Asset Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register New IT Asset"
        subtitle="New assets are automatically initialized with 'Available' status."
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
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={form.asset_name}
                onChange={(e) => setForm({ ...form, asset_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. MacBook Pro 14 M3"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Asset ID *
              </label>
              <input
                type="text"
                required
                value={form.asset_id}
                onChange={(e) => setForm({ ...form, asset_id: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. AST-2015"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Brand *
              </label>
              <input
                type="text"
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. Apple"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Model *
              </label>
              <input
                type="text"
                required
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. MacBook Pro 14 (2024)"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Serial Number *
              </label>
              <input
                type="text"
                required
                value={form.serial_number}
                onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. C02XY123ABCD"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Purchase Date *
              </label>
              <input
                type="date"
                required
                value={form.purchase_date}
                onChange={(e) => setForm({ ...form, purchase_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Warranty Expiry Date *
              </label>
              <input
                type="date"
                required
                value={form.warranty_expiry_date}
                onChange={(e) => setForm({ ...form, warranty_expiry_date: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Purchase Price (INR ₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={form.purchase_price}
                onChange={(e) => setForm({ ...form, purchase_price: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. 165000.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              placeholder="Optional hardware configuration or procurement notes..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Register Asset"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Asset Modal */}
      <Modal
        open={Boolean(assignAsset)}
        onClose={() => setAssignAsset(null)}
        title={`Assign ${assignAsset?.asset_name || "Asset"}`}
        subtitle="Only Active employees can receive IT asset assignments."
      >
        <form onSubmit={handleAssign} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Select Active Employee *
            </label>
            <select
              required
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
            >
              <option value="">-- Choose an active employee --</option>
              {activeEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employee_name} ({emp.employee_id}) — {emp.department}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setAssignAsset(null)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedEmpId}
              className="px-4 py-2 text-sm font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 disabled:opacity-50"
            >
              {submitting ? "Assigning..." : "Confirm Assignment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function AssetsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-stone-500">Loading IT assets...</div>}>
      <AssetsContent />
    </Suspense>
  );
}
