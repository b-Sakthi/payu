"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Edit2, History, UserMinus, UserPlus, AlertTriangle, Wrench, Archive } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatINR } from "@/lib/format";
import type { Asset, AssetCategory, AssetStatus, AssetStatusHistory, Employee } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const CATEGORIES: AssetCategory[] = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

export default function AssetDetailPage() {
  const params = useParams();
  const assetId = Number(params.id);

  const [asset, setAsset] = useState<Asset | null>(null);
  const [history, setHistory] = useState<AssetStatusHistory[]>([]);
  const [activeEmployees, setActiveEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [confirmRetireOpen, setConfirmRetireOpen] = useState(false);
  const [confirmUnassignOpen, setConfirmUnassignOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editForm, setEditForm] = useState({
    asset_name: "",
    asset_id: "",
    category: "Laptop" as AssetCategory,
    brand: "",
    model: "",
    serial_number: "",
    purchase_date: "",
    purchase_price: "",
    warranty_expiry_date: "",
    status: "Available" as AssetStatus,
    notes: "",
  });

  const loadAsset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, histData] = await Promise.all([
        api.getAsset(assetId),
        api.getAssetHistory(assetId),
      ]);
      setAsset(data);
      setHistory(histData);
      setEditForm({
        asset_name: data.asset_name,
        asset_id: data.asset_id,
        category: data.category,
        brand: data.brand,
        model: data.model,
        serial_number: data.serial_number,
        purchase_date: data.purchase_date,
        purchase_price: data.purchase_price,
        warranty_expiry_date: data.warranty_expiry_date,
        status: data.status,
        notes: data.notes || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Asset not found");
    } finally {
      setLoading(false);
    }
  }, [assetId]);

  useEffect(() => {
    if (!Number.isNaN(assetId)) {
      loadAsset();
    }
    api
      .listEmployees({ employment_status: "Active", page_size: 100 })
      .then((res) => setActiveEmployees(res.items))
      .catch(() => setActiveEmployees([]));
  }, [assetId, loadAsset]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setActionError(null);
    try {
      await api.updateAsset(assetId, {
        ...editForm,
        purchase_price: parseFloat(editForm.purchase_price),
        notes: editForm.notes || null,
      });
      setEditOpen(false);
      await loadAsset();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update asset");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmpId) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await api.assignAsset(assetId, parseInt(selectedEmpId, 10));
      setAssignOpen(false);
      await loadAsset();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to assign asset");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async () => {
    setActionError(null);
    setSubmitting(true);
    try {
      await api.unassignAsset(assetId);
      setConfirmUnassignOpen(false);
      await loadAsset();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to unassign asset");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus: AssetStatus, notes?: string) => {
    setActionError(null);
    setSubmitting(true);
    try {
      await api.updateAssetStatus(assetId, newStatus, notes);
      setConfirmRetireOpen(false);
      await loadAsset();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update status");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-xs text-stone-500">Loading asset details...</div>;
  }

  if (error || !asset) {
    return (
      <div className="bg-white border border-red-200 rounded-lg p-6 text-sm text-red-700 space-y-3">
        <p>{error || "Asset not found."}</p>
        <Link href="/assets" className="text-xs font-medium underline text-charcoal-900">
          Back to IT Assets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/assets"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-charcoal-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to IT Assets
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {asset.status === "Available" && (
            <button
              onClick={() => {
                setActionError(null);
                setSelectedEmpId(activeEmployees[0]?.id ? String(activeEmployees[0].id) : "");
                setAssignOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800"
            >
              <UserPlus className="w-3.5 h-3.5 text-champagne-400" />
              Assign Asset
            </button>
          )}
          {asset.status === "Assigned" && (
            <button
              onClick={() => {
                setActionError(null);
                setConfirmUnassignOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50"
            >
              <UserMinus className="w-3.5 h-3.5" />
              Unassign Asset
            </button>
          )}
          {asset.status === "Available" && (
            <button
              onClick={() => handleStatusChange("Under Maintenance", "Sent for maintenance")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-amber-800 rounded-md hover:bg-amber-50"
            >
              <Wrench className="w-3.5 h-3.5" />
              Maintenance
            </button>
          )}
          {asset.status === "Under Maintenance" && (
            <button
              onClick={() => handleStatusChange("Available", "Maintenance completed")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-emerald-200 text-emerald-700 rounded-md hover:bg-emerald-50"
            >
              Mark Available
            </button>
          )}
          {asset.status !== "Assigned" && asset.status !== "Retired" && (
            <button
              onClick={() => {
                setActionError(null);
                setConfirmRetireOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-red-200 text-red-700 rounded-md hover:bg-red-50"
            >
              <Archive className="w-3.5 h-3.5" />
              Retire
            </button>
          )}
          <button
            onClick={() => {
              setActionError(null);
              setEditOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-stone-200 text-charcoal-800 rounded-md hover:bg-cream-50"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit Details
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
            <div>
              <span className="font-mono text-xs text-stone-500">{asset.asset_id}</span>
              <h2 className="text-base font-semibold text-charcoal-900">{asset.asset_name}</h2>
            </div>
            <StatusBadge label={asset.status} />
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-6 text-sm">
            <div>
              <p className="text-xs text-stone-500">Category</p>
              <p className="font-medium text-charcoal-900 mt-0.5">{asset.category}</p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Brand & Model</p>
              <p className="font-medium text-charcoal-900 mt-0.5">
                {asset.brand} — {asset.model}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Serial Number</p>
              <p className="font-mono text-xs font-medium text-charcoal-900 mt-0.5">
                {asset.serial_number}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Purchase Price (INR)</p>
              <p className="font-semibold text-charcoal-900 mt-0.5">
                {formatINR(asset.purchase_price)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Purchase Date</p>
              <p className="font-medium text-charcoal-900 mt-0.5">
                {formatDate(asset.purchase_date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-500">Warranty Expiry Date</p>
              <p
                className={`font-medium mt-0.5 inline-flex items-center gap-1 ${
                  asset.warranty_expiring_soon ? "text-amber-700" : "text-charcoal-900"
                }`}
              >
                {asset.warranty_expiring_soon && <AlertTriangle className="w-3.5 h-3.5" />}
                {formatDate(asset.warranty_expiry_date)}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-stone-500">Additional Notes</p>
              <p className="text-stone-700 mt-1 text-sm leading-relaxed">
                {asset.notes || "No additional notes recorded."}
              </p>
            </div>
          </div>
        </div>

        {/* Assignment Card */}
        <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden h-fit">
          <div className="px-5 py-3.5 border-b border-stone-200 bg-cream-50">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
              Current Assignment
            </h3>
          </div>
          <div className="p-5">
            {asset.assigned_employee ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-stone-500">Assigned Employee</p>
                  <p className="font-semibold text-charcoal-900 mt-0.5">
                    {asset.assigned_employee.employee_name}
                  </p>
                  <p className="font-mono text-xs text-stone-500">
                    {asset.assigned_employee.employee_id}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">Department</p>
                  <p className="text-charcoal-900">{asset.assigned_employee.department}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">Work Email</p>
                  <p className="text-stone-700 text-xs">{asset.assigned_employee.email}</p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-stone-500 space-y-2">
                <p>This asset is not currently assigned to any employee.</p>
                {asset.status !== "Available" && (
                  <p className="text-amber-700 font-medium">
                    Status is &ldquo;{asset.status}&rdquo;. Only Available assets can be assigned.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Asset Status History */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-3.5 border-b border-stone-200 bg-cream-50 flex items-center gap-2">
          <History className="w-4 h-4 text-champagne-600" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
            Asset Lifecycle & Status History ({history.length})
          </h3>
        </div>
        <div className="divide-y divide-stone-100">
          {history.length === 0 ? (
            <p className="p-6 text-xs text-stone-500">No lifecycle status changes recorded yet.</p>
          ) : (
            history.map((item) => (
              <div key={item.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.previous_status ? (
                      <>
                        <StatusBadge label={item.previous_status} />
                        <span className="text-xs text-stone-400">→</span>
                      </>
                    ) : (
                      <span className="text-xs text-stone-500">Initialized as</span>
                    )}
                    <StatusBadge label={item.new_status} />
                  </div>
                  {item.notes && <p className="text-xs text-stone-600">{item.notes}</p>}
                </div>
                <div className="text-left sm:text-right text-[11px] text-stone-500 shrink-0">
                  <p className="font-medium text-stone-700">{item.changed_by}</p>
                  <p className="inline-flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {new Date(item.changed_at).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit IT Asset"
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
              <label className="block text-xs font-medium text-stone-700 mb-1">Asset Name *</label>
              <input
                type="text"
                required
                value={editForm.asset_name}
                onChange={(e) => setEditForm({ ...editForm, asset_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Category *</label>
              <select
                value={editForm.category}
                onChange={(e) =>
                  setEditForm({ ...editForm, category: e.target.value as AssetCategory })
                }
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
              <label className="block text-xs font-medium text-stone-700 mb-1">Brand *</label>
              <input
                type="text"
                required
                value={editForm.brand}
                onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Model *</label>
              <input
                type="text"
                required
                value={editForm.model}
                onChange={(e) => setEditForm({ ...editForm, model: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Purchase Date *
              </label>
              <input
                type="date"
                required
                value={editForm.purchase_date}
                onChange={(e) => setEditForm({ ...editForm, purchase_date: e.target.value })}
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
                value={editForm.warranty_expiry_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, warranty_expiry_date: e.target.value })
                }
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
                value={editForm.purchase_price}
                onChange={(e) => setEditForm({ ...editForm, purchase_price: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Status</label>
              <select
                value={editForm.status}
                onChange={(e) =>
                  setEditForm({ ...editForm, status: e.target.value as AssetStatus })
                }
                disabled={asset.status === "Assigned"}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500 disabled:bg-stone-100"
              >
                <option value="Available">Available</option>
                {asset.status === "Assigned" && <option value="Assigned">Assigned</option>}
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Retired">Retired</option>
              </select>
            </div>
          </div>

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

      {/* Assign Modal */}
      <ConfirmDialog
        open={confirmRetireOpen}
        onClose={() => setConfirmRetireOpen(false)}
        onConfirm={() => handleStatusChange("Retired", "Asset decommissioned and retired")}
        title="Retire IT Asset"
        message={`Are you sure you want to retire "${asset.asset_name}" (${asset.asset_id})? Retired assets cannot be assigned to employees.`}
        confirmLabel="Retire Asset"
        loading={submitting}
      />

      <ConfirmDialog
        open={confirmUnassignOpen}
        onClose={() => setConfirmUnassignOpen(false)}
        onConfirm={handleUnassign}
        title="Unassign IT Asset"
        message={`Return "${asset.asset_name}" (${asset.asset_id}) from ${asset.assigned_employee?.employee_name || "the employee"} and mark it Available?`}
        confirmLabel="Confirm Return"
        loading={submitting}
        danger={false}
      />
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title={`Assign ${asset.asset_name}`}
        subtitle="Select an Active employee to receive this asset."
      >
        <form onSubmit={handleAssign} className="space-y-4">
          {actionError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {actionError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Active Employee *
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
              onClick={() => setAssignOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md"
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
