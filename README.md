# Smart IT Asset & Subscription Management System

An enterprise-grade full-stack web application for managing employees, company-owned IT assets, asset assignments, software & cloud subscriptions, calendar-based renewals, license utilization, and INR (₹) technology expense analytics.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Folder Structure](#folder-structure)
5. [Prerequisites](#prerequisites)
6. [Environment Configuration](#environment-configuration)
7. [Quick Start with Docker Compose](#quick-start-with-docker-compose)
8. [Manual Local Setup](#manual-local-setup)
9. [Database Setup & Seeding](#database-setup--seeding)
10. [API Documentation](#api-documentation)
11. [Business Logic & Calculations](#business-logic--calculations)
12. [Testing Instructions](#testing-instructions)
13. [Known Limitations](#known-limitations)

---

## Project Overview

Organizations frequently lose visibility into hardware inventory, warranty expirations, and recurring SaaS/cloud spend. This system centralizes IT operations into a single interface backed by a relational PostgreSQL database and a FastAPI REST API, computing all financial metrics, license utilization, and renewal alerts dynamically from live records.

---

## Features

- **Executive Dashboard**: 12 live KPI cards, 4 interactive Recharts visualizations (Asset Distribution by Category & Status, Monthly Subscription Expenses by Category, Software License Utilization), upcoming 30-day renewals & expiring warranties, recently added assets, and activity feed.
- **Employee Management**: Directory with search, department & status filtering, creation, editing, unique Employee ID and email enforcement, and an **Employee Detail & Asset Assignment History** view tracking current and previously returned assets with assignment/return timestamps.
- **IT Asset Management**: Full lifecycle tracking (`Available`, `Assigned`, `Under Maintenance`, `Retired`), search/filter/sort, detail view, single-employee assignment/unassignment, confirmation dialogs for destructive actions, **Asset Status History** timeline, and 30-day warranty expiration alerts.
- **Subscription & License Management**: Track Monthly, Quarterly, Half-Yearly, and Yearly subscriptions; **7 / 15 / 30-day and Expired renewal alerts** with dynamic days remaining; auto-renewal toggles; calendar-based renewal advancement; license utilization bars; and `< 50%` utilization highlighting.
- **Technology Expense Analytics**: Normalized monthly and annual spend in INR (₹), category-wise spend breakdown, unused license counts, and estimated monthly wasted spend.
- **Reports & Export Center**: Export IT asset inventory, subscription details, and monthly/annual expense reports as **CSV** or **PDF** with date-range filtering and summary totals.
- **Navigation & Alerts**: Persistent responsive sidebar, breadcrumbs, global search, 30-day renewal/warranty notification bell, and backend health diagnostics in Settings.

---

## Technology Stack

- **Frontend**: Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide React
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.0, `python-dateutil`
- **Database**: PostgreSQL 16 (`NUMERIC(12, 2)` for monetary values, foreign keys, check constraints, indexes)
- **Infrastructure**: Docker & Docker Compose
- **Testing**: Pytest + FastAPI `TestClient`

---

## Folder Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── assets.py
│   │   │   ├── dashboard.py
│   │   │   ├── employees.py
│   │   │   └── subscriptions.py
│   │   ├── services/
│   │   │   ├── calculations.py
│   │   │   ├── helpers.py
│   │   │   └── seed.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── Dockerfile
│   └── requirements.txt
├── db/
│   ├── schema.sql
│   └── seed.sql
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── analytics/page.tsx
│   │   │   ├── assets/
│   │   │   │   ├── [id]/page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── employees/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   ├── subscriptions/
│   │   │   │   ├── [id]/page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   ├── AppShell.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── StatusBadge.tsx
│   │   └── lib/
│   │       ├── api.ts
│   │       ├── format.ts
│   │       └── types.ts
│   ├── Dockerfile
│   ├── next.config.ts
│   ├── package.json
│   └── tailwind.config.ts
├── screenshots/
├── tests/
│   ├── conftest.py
│   ├── test_assets.py
│   ├── test_calculations.py
│   ├── test_dashboard.py
│   ├── test_employees.py
│   └── test_subscriptions.py
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## Prerequisites

- **Option A (Recommended)**: Docker & Docker Compose
- **Option B (Local)**:
  - Python 3.11+
  - Node.js 20+ and npm
  - PostgreSQL 15+

---

## Environment Configuration

Copy `.env.example` to `.env` and adjust if needed:

```bash
cp .env.example .env
```

Key variables:
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`
- `DATABASE_URL`: SQLAlchemy connection string (e.g., `postgresql+psycopg://payassured:payassured_secret@localhost:5432/it_asset_db`)
- `CORS_ORIGINS`: Comma-separated allowed frontend origins
- `AUTO_SEED`: Set `true` to automatically seed sample data when the database is empty on backend startup
- `NEXT_PUBLIC_API_URL`: Backend URL used by the Next.js frontend (default `http://localhost:8000`)

---

## Quick Start with Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Swagger UI: http://localhost:8000/docs

PostgreSQL automatically initializes `db/schema.sql` and `db/seed.sql` on first boot.

---

## Manual Local Setup

### 1. Backend Startup

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend Startup

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

---

## Database Setup & Seeding

If running PostgreSQL manually without Docker:

```bash
psql -U postgres -c "CREATE DATABASE it_asset_db;"
psql -U postgres -d it_asset_db -f db/schema.sql
psql -U postgres -d it_asset_db -f db/seed.sql
```

Alternatively, with `AUTO_SEED=true`, the FastAPI backend creates tables via SQLAlchemy and runs `app/services/seed.py` on startup if the `employees` table is empty.

Seed data includes:
- **6 fictional employees** (5 Active, 1 Inactive)
- **12 IT assets** across Laptop, Desktop, Mobile Phone, Monitor, Networking Equipment, and Accessories (including warranties expiring within 30 days, Maintenance, and Retired items)
- **9 subscriptions** across Monthly, Quarterly, Half-Yearly, and Yearly billing cycles (including low-utilization `< 50%` subscriptions, 30-day renewals, and a Cancelled subscription)

---

## API Documentation

Interactive OpenAPI/Swagger documentation is available at `/docs` (and ReDoc at `/redoc`).

### Endpoints Summary

- **Employees**
  - `POST /employees` — Create employee
  - `GET /employees` — List employees (`search`, `department`, `employment_status`, `sort_by`, `sort_order`, `page`, `page_size`)
  - `GET /employees/{id}` — Get employee details + assigned assets & assignment history
  - `GET /employees/{id}/asset-history` — Get full employee asset assignment/return history
  - `PATCH /employees/{id}` — Update employee details/status
- **IT Assets**
  - `POST /assets` — Register asset (defaults to `Available`)
  - `GET /assets` — List assets (`search`, `category`, `status`, `assigned_employee_id`, `warranty_expiring_days`, sorting, pagination)
  - `GET /assets/{id}` — Get asset detail
  - `PATCH /assets/{id}` — Update asset details/status
  - `PATCH /assets/{id}/status` — Transition asset lifecycle status with history logging
  - `GET /assets/{id}/history` — Get asset lifecycle status change history
  - `POST /assets/{id}/assign` — Assign `Available` asset to an `Active` employee
  - `POST /assets/{id}/unassign` — Unassign asset and return status to `Available`
- **Subscriptions**
  - `POST /subscriptions` — Create subscription
  - `GET /subscriptions` — List subscriptions (`search`, `category`, `billing_cycle`, `status`, `renewal_status`, `low_utilization`, `renewing_within_days`, sorting, pagination)
  - `GET /subscriptions/{id}` — Get subscription detail
  - `PATCH /subscriptions/{id}` — Update subscription or license usage
  - `POST /subscriptions/{id}/renew` — Advance `next_renewal_date` using calendar-based math
- **Dashboard & Analytics**
  - `GET /dashboard/summary` — All 12 KPI summary metrics, distributions, recent assets, and activity logs
  - `GET /dashboard/expenses` — INR expense totals, category breakdown, and license utilization analysis
  - `GET /dashboard/upcoming-renewals?days=30` — 7/15/30-day & expired subscription alerts + expiring warranties
- **Reports & Exports**
  - `GET /reports/summary` — Live summary metrics for selected date range
  - `GET /reports/assets/export?format=csv|pdf` — Export IT asset inventory report
  - `GET /reports/subscriptions/export?format=csv|pdf` — Export subscriptions & license report
  - `GET /reports/expenses/export?format=csv|pdf` — Export monthly & annual expense report
- **System**
  - `GET /health` — Service health check

---

## Business Logic & Calculations

All monetary values use `Decimal` (`NUMERIC(12, 2)`) in **INR (₹)** with `ROUND_HALF_UP`:

- **Monthly Equivalent**:
  - Monthly: `Cost` | Quarterly: `Cost / 3` | Half-Yearly: `Cost / 6` | Yearly: `Cost / 12`
- **Annual Equivalent**:
  - Monthly: `Cost × 12` | Quarterly: `Cost × 4` | Half-Yearly: `Cost × 2` | Yearly: `Cost`
- **License Utilization**: `(Used Licenses / Total Licenses) × 100` (flagged if `< 50%`)
- **Unused Licenses**: `Total Licenses - Used Licenses`
- **Estimated Monthly Unused License Cost**: `Monthly Equivalent Cost × (Unused Licenses / Total Licenses)`
- **Calendar Renewals**: Uses `dateutil.relativedelta` (`+1`, `+3`, `+6`, `+12` months) to preserve month-end boundaries accurately.
- **Expense Exclusions**: `Expired` and `Cancelled` subscriptions are excluded from recurring expense totals.

---

## Testing Instructions

Run the automated backend & business logic test suite from the project root:

```bash
# Using the backend virtual environment
backend/.venv/Scripts/python.exe -m pytest tests -v
# Or on macOS/Linux:
# pytest tests -v
```

Test coverage includes:
- `tests/test_calculations.py`: Monthly/annual equivalents, license utilization, unused license cost, calendar month-end renewals
- `tests/test_employees.py`: Creation, filtering, duplicate ID/email rejection, status updates
- `tests/test_assets.py`: Price/date validation, default status, active-only assignment, double-assignment prevention, maintenance/retired blocks, unassignment
- `tests/test_subscriptions.py`: Cost/license/date validation, calendar renewal, cancelled renewal rejection
- `tests/test_dashboard.py`: Dynamic KPI aggregation, exclusion of Expired/Cancelled subscriptions, 30-day alerts

---

## Known Limitations

- Single-tenant admin experience without user authentication/RBAC (designed for internal IT operations evaluation).
- Activity logs record mutations performed through the API; direct SQL edits outside the API are not automatically logged.

---

## Screenshots

### Main Dashboard
![Main Dashboard](screenshots/dashboard.png)

### Employee Management
![Employee Management](screenshots/employees.png)

### IT Asset Inventory
![IT Asset Inventory](screenshots/assets.png)

### Asset Assignment & Lifecycle History
![Asset Assignment & Lifecycle History](screenshots/asset-assignment.png)

### Subscription Management & Renewal Alerts
![Subscription Management](screenshots/subscriptions.png)

### Expense Analytics
![Expense Analytics](screenshots/expense-analytics.png)

### Reports & Export Center
![Reports & Export Center](screenshots/reports.png)
