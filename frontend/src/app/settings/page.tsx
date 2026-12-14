"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Database, ExternalLink, Server, ShieldCheck } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function SettingsPage() {
  const [health, setHealth] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then((res) => (res.ok ? setHealth("online") : setHealth("offline")))
      .catch(() => setHealth("offline"));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 bg-cream-50 flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-champagne-600" />
          <h2 className="text-sm font-semibold text-charcoal-900">
            Organization & Financial Configuration
          </h2>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-xs text-stone-500">Organization Name</p>
            <p className="font-medium text-charcoal-900 mt-1">PayAssured Enterprise IT</p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Reporting Currency</p>
            <p className="font-medium text-charcoal-900 mt-1">Indian Rupee (INR ₹)</p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Renewal & Warranty Alert Window</p>
            <p className="font-medium text-charcoal-900 mt-1">30 Calendar Days</p>
          </div>
          <div>
            <p className="text-xs text-stone-500">Low License Utilization Threshold</p>
            <p className="font-medium text-charcoal-900 mt-1">Below 50.0%</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 bg-cream-50 flex items-center gap-2.5">
          <Server className="w-4 h-4 text-champagne-600" />
          <h2 className="text-sm font-semibold text-charcoal-900">
            Backend API & Database Diagnostics
          </h2>
        </div>

        <div className="p-6 space-y-4 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-stone-100">
            <div className="flex items-center gap-2.5">
              <Database className="w-4 h-4 text-stone-500" />
              <div>
                <p className="font-medium text-charcoal-900">FastAPI Service Endpoint</p>
                <p className="text-xs font-mono text-stone-500">{API_BASE}</p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border ${
                health === "online"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : health === "offline"
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-stone-100 text-stone-600 border-stone-200"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {health === "online" ? "Connected" : health === "offline" ? "Unreachable" : "Checking..."}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="font-medium text-charcoal-900">Swagger / OpenAPI Documentation</p>
              <p className="text-xs text-stone-500">
                Interactive REST API specification and schema explorer
              </p>
            </div>
            <a
              href={`${API_BASE}/docs`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-charcoal-900 text-white rounded-md hover:bg-charcoal-800"
            >
              Open API Docs <ExternalLink className="w-3.5 h-3.5 text-champagne-400" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
