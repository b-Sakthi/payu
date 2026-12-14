"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  Laptop,
  LayoutDashboard,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { UpcomingRenewals } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employees", label: "Employees", icon: Users },
  { href: "/assets", label: "IT Assets", icon: Laptop },
  { href: "/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/analytics", label: "Expense Analytics", icon: BarChart3 },
  { href: "/reports", label: "Reports & Export", icon: FileSpreadsheet },
  { href: "/settings", label: "Settings", icon: Settings },
];

function getBreadcrumbs(pathname: string): { label: string; href?: string }[] {
  if (pathname === "/") return [{ label: "Dashboard" }];
  const parts = pathname.split("/").filter(Boolean);
  const crumbs: { label: string; href?: string }[] = [{ label: "Dashboard", href: "/" }];
  const labels: Record<string, string> = {
    employees: "Employees",
    assets: "IT Assets",
    subscriptions: "Subscriptions",
    analytics: "Expense Analytics",
    reports: "Reports & Export",
    settings: "Settings",
  };
  parts.forEach((part, idx) => {
    const href = "/" + parts.slice(0, idx + 1).join("/");
    const isLast = idx === parts.length - 1;
    const label = labels[part] || (isLast && /^\d+$/.test(part) ? `#${part}` : part);
    crumbs.push(isLast ? { label } : { label, href });
  });
  return crumbs;
}

function getPageTitle(pathname: string): string {
  if (pathname === "/") return "Executive Dashboard";
  if (pathname.startsWith("/employees")) return "Employee Directory";
  if (pathname.startsWith("/assets/")) return "IT Asset Details";
  if (pathname.startsWith("/assets")) return "IT Asset Inventory";
  if (pathname.startsWith("/subscriptions/")) return "Subscription Details";
  if (pathname.startsWith("/subscriptions")) return "Subscriptions & Licenses";
  if (pathname.startsWith("/analytics")) return "Technology Expense Analytics";
  if (pathname.startsWith("/reports")) return "Reports & Export Center";
  if (pathname.startsWith("/settings")) return "System Settings";
  return "IT Asset & Subscription Management";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [upcoming, setUpcoming] = useState<UpcomingRenewals | null>(null);

  useEffect(() => {
    api
      .getUpcomingRenewals(30)
      .then(setUpcoming)
      .catch(() => setUpcoming(null));
  }, [pathname]);

  const notificationCount =
    (upcoming?.upcoming_subscriptions.length || 0) +
    (upcoming?.expiring_warranties.length || 0);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("EMP-")) {
      router.push(`/employees?search=${encodeURIComponent(q)}`);
    } else if (q.toUpperCase().startsWith("AST-")) {
      router.push(`/assets?search=${encodeURIComponent(q)}`);
    } else if (pathname.startsWith("/employees")) {
      router.push(`/employees?search=${encodeURIComponent(q)}`);
    } else if (pathname.startsWith("/subscriptions")) {
      router.push(`/subscriptions?search=${encodeURIComponent(q)}`);
    } else {
      router.push(`/assets?search=${encodeURIComponent(q)}`);
    }
  };

  const breadcrumbs = getBreadcrumbs(pathname);
  const pageTitle = getPageTitle(pathname);

  return (
    <div className="min-h-screen flex bg-cream-50 text-charcoal-900">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-charcoal-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Persistent Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-stone-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-stone-200">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-charcoal-900 flex items-center justify-center border border-champagne-500/40">
              <ShieldCheck className="w-4 h-4 text-champagne-400" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-charcoal-900 block leading-none">
                PayAssured
              </span>
              <span className="text-[11px] text-stone-500 font-medium">
                IT Asset Suite
              </span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-stone-500 hover:text-charcoal-900"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? "bg-cream-100 text-charcoal-900 border border-champagne-500/30"
                    : "text-stone-600 hover:bg-stone-100/70 hover:text-charcoal-900 border border-transparent"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? "text-champagne-600" : "text-stone-400"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Profile Section */}
        <div className="p-4 border-t border-stone-200 bg-cream-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-charcoal-900 text-champagne-400 flex items-center justify-center text-xs font-semibold border border-champagne-500/40">
              IT
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-charcoal-900 truncate">
                IT Operations Admin
              </p>
              <p className="text-xs text-stone-500 truncate">
                admin@payassured-it.in
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-stone-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-stone-600 hover:text-charcoal-900 rounded-md hover:bg-stone-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-stone-500">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-stone-400" />}
                    {crumb.href ? (
                      <Link href={crumb.href} className="hover:text-charcoal-900 transition-colors">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-stone-700 font-medium">{crumb.label}</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-charcoal-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search */}
            <form onSubmit={handleGlobalSearch} className="hidden md:block relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search assets, EMP-ID..."
                className="w-56 lg:w-64 pl-9 pr-3 py-1.5 text-sm bg-cream-50 border border-stone-200 rounded-md text-charcoal-900 placeholder:text-stone-400 focus:outline-none focus:border-champagne-500 focus:bg-white transition-colors"
              />
            </form>

            {/* Notification Area */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-md border border-stone-200 bg-white hover:bg-cream-50 text-stone-600 hover:text-charcoal-900 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-champagne-600 text-white text-[10px] font-semibold flex items-center justify-center">
                    {notificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-stone-200 rounded-lg shadow-lg z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-stone-200 bg-cream-50 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                        30-Day Alerts ({notificationCount})
                      </span>
                      <button
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-stone-500 hover:text-charcoal-900"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                      {notificationCount === 0 && (
                        <div className="p-4 text-xs text-stone-500 text-center">
                          No upcoming renewals or expiring warranties in the next 30 days.
                        </div>
                      )}
                      {upcoming?.upcoming_subscriptions.map((sub) => (
                        <Link
                          key={`sub-${sub.id}`}
                          href={`/subscriptions/${sub.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 hover:bg-cream-50 transition-colors"
                        >
                          <p className="text-xs font-medium text-charcoal-900">
                            Renewal: {sub.subscription_name}
                          </p>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            {sub.service_provider} • Due {formatDate(sub.next_renewal_date)}
                          </p>
                        </Link>
                      ))}
                      {upcoming?.expiring_warranties.map((asset) => (
                        <Link
                          key={`ast-${asset.id}`}
                          href={`/assets/${asset.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 hover:bg-cream-50 transition-colors"
                        >
                          <p className="text-xs font-medium text-charcoal-900">
                            Warranty Expiring: {asset.asset_name}
                          </p>
                          <p className="text-[11px] text-stone-500 mt-0.5">
                            {asset.asset_id} • Expires {formatDate(asset.warranty_expiry_date)}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
