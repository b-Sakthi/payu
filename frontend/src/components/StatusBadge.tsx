import React from "react";

const STYLES: Record<string, string> = {
  Active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Available: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Assigned: "bg-amber-50/80 text-champagne-700 border-champagne-400/40",
  "Under Maintenance": "bg-orange-50 text-orange-700 border-orange-200",
  Retired: "bg-stone-100 text-stone-600 border-stone-200",
  Inactive: "bg-stone-100 text-stone-600 border-stone-200",
  Expired: "bg-red-50 text-red-700 border-red-200",
  Cancelled: "bg-stone-100 text-stone-600 border-stone-200",
  "Low Utilization": "bg-red-50 text-red-700 border-red-200",
  "Expiring Soon": "bg-amber-50 text-amber-800 border-amber-200",
};

interface StatusBadgeProps {
  label: string;
  className?: string;
}

export function StatusBadge({ label, className = "" }: StatusBadgeProps) {
  const style = STYLES[label] || "bg-stone-100 text-stone-700 border-stone-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border ${style} ${className}`}
    >
      {label}
    </span>
  );
}
