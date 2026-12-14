"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Edit2, History, Plus, Search, Users } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Employee, EmploymentStatus } from "@/lib/types";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";

const DEPARTMENTS = ["Engineering", "Product", "Design", "Finance", "Operations", "HR", "Sales", "IT"];

function EmployeesContent() {
  const searchParams = useSearchParams();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [department, setDepartment] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    employee_name: "",
    employee_id: "",
    email: "",
    department: "Engineering",
    employment_status: "Active" as EmploymentStatus,
  });

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listEmployees({
        search: search || undefined,
        department: department || undefined,
        employment_status: statusFilter || undefined,
        page_size: 100,
      });
      setEmployees(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load employees");
    } finally {
      setLoading(false);
    }
  }, [search, department, statusFilter]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm({
      employee_name: "",
      employee_id: "",
      email: "",
      department: "Engineering",
      employment_status: "Active",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      employee_name: emp.employee_name,
      employee_id: emp.employee_id,
      email: emp.email,
      department: emp.department,
      employment_status: emp.employment_status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      if (editingEmployee) {
        await api.updateEmployee(editingEmployee.id, form);
      } else {
        await api.createEmployee(form);
      }
      setModalOpen(false);
      await loadEmployees();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Failed to save employee");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-stone-200 rounded-lg p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, email..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500 focus:bg-white"
            />
          </div>

          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-cream-50 border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-charcoal-900 text-white hover:bg-charcoal-800 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 text-champagne-400" />
          Add Employee
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-champagne-600" />
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
              Employees ({total})
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-50/50">
                <th className="py-3 px-5">Employee ID</th>
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Assigned Assets</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-400 text-xs">
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-500 text-xs">
                    No employees match your current filters.
                  </td>
                </tr>
              ) : (
                employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-cream-50/60 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs text-stone-700">
                      <Link href={`/employees/${emp.id}`} className="hover:underline font-medium text-charcoal-900">
                        {emp.employee_id}
                      </Link>
                    </td>
                    <td className="py-3 px-5 font-medium text-charcoal-900">
                      <Link href={`/employees/${emp.id}`} className="hover:text-champagne-700">
                        {emp.employee_name}
                      </Link>
                    </td>
                    <td className="py-3 px-5 text-stone-600">{emp.email}</td>
                    <td className="py-3 px-5 text-stone-700">{emp.department}</td>
                    <td className="py-3 px-5 text-stone-700 font-medium">
                      {emp.assigned_assets_count}
                    </td>
                    <td className="py-3 px-5">
                      <StatusBadge label={emp.employment_status} />
                    </td>
                    <td className="py-3 px-5 text-right space-x-2 whitespace-nowrap">
                      <Link
                        href={`/employees/${emp.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-champagne-700 bg-cream-100 border border-champagne-400/40 rounded hover:bg-champagne-400/20 transition-colors"
                      >
                        <History className="w-3 h-3" />
                        History
                      </Link>
                      <button
                        onClick={() => openEditModal(emp)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-charcoal-800 border border-stone-200 rounded hover:bg-cream-100 transition-colors"
                      >
                        <Edit2 className="w-3 h-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEmployee ? "Edit Employee" : "Add New Employee"}
        subtitle="Only active employees are eligible for new IT asset assignments."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Employee Name *
              </label>
              <input
                type="text"
                required
                value={form.employee_name}
                onChange={(e) => setForm({ ...form, employee_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. Aarav Mehta"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Employee ID *
              </label>
              <input
                type="text"
                required
                value={form.employee_id}
                onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
                placeholder="e.g. EMP-1007"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Work Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              placeholder="name@company.in"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Department *
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Employment Status *
              </label>
              <select
                value={form.employment_status}
                onChange={(e) =>
                  setForm({ ...form, employment_status: e.target.value as EmploymentStatus })
                }
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-md focus:outline-none focus:border-champagne-500"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-stone-600 border border-stone-200 rounded-md hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : editingEmployee ? "Save Changes" : "Create Employee"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function EmployeesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-xs text-stone-500">Loading employees...</div>}>
      <EmployeesContent />
    </Suspense>
  );
}
