-- Smart IT Asset & Subscription Management System
-- PostgreSQL Database Schema

CREATE TABLE IF NOT EXISTS employees (
    id SERIAL PRIMARY KEY,
    employee_name VARCHAR(150) NOT NULL,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    employment_status VARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (employment_status IN ('Active', 'Inactive')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_employee_id ON employees (employee_id);
CREATE INDEX IF NOT EXISTS idx_employees_email ON employees (email);
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees (department);
CREATE INDEX IF NOT EXISTS idx_employees_status ON employees (employment_status);

CREATE TABLE IF NOT EXISTS assets (
    id SERIAL PRIMARY KEY,
    asset_name VARCHAR(200) NOT NULL,
    asset_id VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL
        CHECK (category IN (
            'Laptop',
            'Desktop',
            'Mobile Phone',
            'Monitor',
            'Networking Equipment',
            'Accessories',
            'Other'
        )),
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(150) NOT NULL,
    serial_number VARCHAR(150) NOT NULL,
    purchase_date DATE NOT NULL,
    purchase_price NUMERIC(12, 2) NOT NULL CHECK (purchase_price > 0),
    warranty_expiry_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Available'
        CHECK (status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')),
    assigned_employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_warranty_after_purchase CHECK (warranty_expiry_date >= purchase_date)
);

CREATE INDEX IF NOT EXISTS idx_assets_asset_id ON assets (asset_id);
CREATE INDEX IF NOT EXISTS idx_assets_category ON assets (category);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets (status);
CREATE INDEX IF NOT EXISTS idx_assets_assigned_employee ON assets (assigned_employee_id);
CREATE INDEX IF NOT EXISTS idx_assets_warranty_expiry ON assets (warranty_expiry_date);

CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    subscription_name VARCHAR(200) NOT NULL,
    service_provider VARCHAR(150) NOT NULL,
    category VARCHAR(60) NOT NULL
        CHECK (category IN (
            'Productivity Software',
            'Cloud Infrastructure',
            'Artificial Intelligence',
            'Developer Tools',
            'Security',
            'Domain and Hosting',
            'Communication',
            'Other'
        )),
    subscription_cost NUMERIC(12, 2) NOT NULL CHECK (subscription_cost > 0),
    billing_cycle VARCHAR(20) NOT NULL
        CHECK (billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')),
    start_date DATE NOT NULL,
    next_renewal_date DATE NOT NULL,
    total_licenses INTEGER NOT NULL CHECK (total_licenses > 0),
    used_licenses INTEGER NOT NULL DEFAULT 0 CHECK (used_licenses >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'Active'
        CHECK (status IN ('Active', 'Expired', 'Cancelled')),
    auto_renewal BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_renewal_after_start CHECK (next_renewal_date >= start_date),
    CONSTRAINT chk_used_lte_total CHECK (used_licenses <= total_licenses)
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_category ON subscriptions (category);
CREATE INDEX IF NOT EXISTS idx_subscriptions_billing_cycle ON subscriptions (billing_cycle);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions (status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_next_renewal ON subscriptions (next_renewal_date);

CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(30) NOT NULL,
    entity_id INTEGER NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS asset_status_history (
    id SERIAL PRIMARY KEY,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL
        CHECK (new_status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')),
    changed_by VARCHAR(150) NOT NULL DEFAULT 'IT Operations Admin',
    notes TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_asset_status_history_asset_id ON asset_status_history (asset_id, changed_at DESC);

CREATE TABLE IF NOT EXISTS employee_asset_history (
    id SERIAL PRIMARY KEY,
    employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    asset_id INTEGER NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    returned_at TIMESTAMPTZ NULL,
    assigned_by VARCHAR(150) NOT NULL DEFAULT 'IT Operations Admin',
    returned_by VARCHAR(150) NULL,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_emp_asset_history_emp_id ON employee_asset_history (employee_id, assigned_at DESC);
CREATE INDEX IF NOT EXISTS idx_emp_asset_history_asset_id ON employee_asset_history (asset_id, assigned_at DESC);
