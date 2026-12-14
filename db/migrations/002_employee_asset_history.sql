-- Migration 002: Employee Asset Assignment History Table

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
