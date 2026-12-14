-- Migration 001: Asset Status History Table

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
