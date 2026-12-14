-- Smart IT Asset & Subscription Management System
-- Fictional Seed Data (INR Monetary Values)

-- 1. Seed Employees (6 employees: 5 Active, 1 Inactive)
INSERT INTO employees (employee_name, employee_id, email, department, employment_status)
VALUES
    ('Aarav Mehta', 'EMP-1001', 'aarav.mehta@novatech-demo.in', 'Engineering', 'Active'),
    ('Priya Nair', 'EMP-1002', 'priya.nair@novatech-demo.in', 'Product', 'Active'),
    ('Rohan Kulkarni', 'EMP-1003', 'rohan.kulkarni@novatech-demo.in', 'Design', 'Active'),
    ('Sneha Iyer', 'EMP-1004', 'sneha.iyer@novatech-demo.in', 'Finance', 'Active'),
    ('Vikram Deshmukh', 'EMP-1005', 'vikram.deshmukh@novatech-demo.in', 'Operations', 'Active'),
    ('Kavita Sharma', 'EMP-1006', 'kavita.sharma@novatech-demo.in', 'Engineering', 'Inactive')
ON CONFLICT (employee_id) DO NOTHING;

-- 2. Seed IT Assets (12 assets across all categories & statuses, including expiring warranties)
INSERT INTO assets (
    asset_name, asset_id, category, brand, model, serial_number,
    purchase_date, purchase_price, warranty_expiry_date, status, assigned_employee_id, notes
)
VALUES
    (
        'MacBook Pro 16 M3 Pro', 'AST-2001', 'Laptop', 'Apple', 'MacBook Pro 16-inch (M3 Pro)', 'C02YM1A2MD6R',
        CURRENT_DATE - INTERVAL '350 days', 249900.00, CURRENT_DATE + INTERVAL '15 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1001'),
        'Primary engineering workstation; warranty expiring soon.'
    ),
    (
        'ThinkPad X1 Carbon Gen 11', 'AST-2002', 'Laptop', 'Lenovo', 'ThinkPad X1 Carbon G11', 'PF4K92LM',
        CURRENT_DATE - INTERVAL '200 days', 168500.00, CURRENT_DATE + INTERVAL '165 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1002'),
        'Assigned to Product Lead.'
    ),
    (
        'Dell UltraSharp 27 4K', 'AST-2003', 'Monitor', 'Dell', 'U2723QE', 'CN09X81K74261',
        CURRENT_DATE - INTERVAL '340 days', 54900.00, CURRENT_DATE + INTERVAL '25 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1003'),
        'Color-calibrated 4K display for UI/UX design.'
    ),
    (
        'iPhone 15 Pro 256GB', 'AST-2004', 'Mobile Phone', 'Apple', 'iPhone 15 Pro', 'F2LZN8Q9P012',
        CURRENT_DATE - INTERVAL '180 days', 134900.00, CURRENT_DATE + INTERVAL '185 days',
        'Available', NULL,
        'QA & mobile testing device in IT inventory.'
    ),
    (
        'Mac Studio M2 Max', 'AST-2005', 'Desktop', 'Apple', 'Mac Studio (M2 Max)', 'G89WM3L1Q902',
        CURRENT_DATE - INTERVAL '400 days', 209900.00, CURRENT_DATE + INTERVAL '330 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1003'),
        'High-memory desktop for design & motion rendering.'
    ),
    (
        'Cisco Meraki MX68 Firewall', 'AST-2006', 'Networking Equipment', 'Cisco', 'Meraki MX68', 'Q2QN-8841-902A',
        CURRENT_DATE - INTERVAL '700 days', 89500.00, CURRENT_DATE + INTERVAL '10 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1005'),
        'Main office gateway appliance; renew hardware support.'
    ),
    (
        'Dell Latitude 7440', 'AST-2007', 'Laptop', 'Dell', 'Latitude 7440', 'DL7440-99182',
        CURRENT_DATE - INTERVAL '90 days', 128000.00, CURRENT_DATE + INTERVAL '275 days',
        'Available', NULL,
        'Ready for onboarding new hires.'
    ),
    (
        'LG DualUp Ergo Monitor', 'AST-2008', 'Monitor', 'LG', '28MQ780-B', 'LG28MQ-44109',
        CURRENT_DATE - INTERVAL '250 days', 46500.00, CURRENT_DATE + INTERVAL '115 days',
        'Available', NULL,
        'Spare ergonomic monitor.'
    ),
    (
        'Keychron Q1 Pro Mechanical', 'AST-2009', 'Accessories', 'Keychron', 'Q1 Pro Wireless', 'KCQ1P-77312',
        CURRENT_DATE - INTERVAL '120 days', 18500.00, CURRENT_DATE + INTERVAL '245 days',
        'Assigned', (SELECT id FROM employees WHERE employee_id = 'EMP-1004'),
        'Issued to Finance team.'
    ),
    (
        'HP EliteBook 840 G9', 'AST-2010', 'Laptop', 'HP', 'EliteBook 840 G9', '5CG2419XKL',
        CURRENT_DATE - INTERVAL '500 days', 112000.00, CURRENT_DATE - INTERVAL '135 days',
        'Under Maintenance', NULL,
        'Battery replacement in progress at vendor service center.'
    ),
    (
        'Ubiquiti UniFi U6 Pro AP', 'AST-2011', 'Networking Equipment', 'Ubiquiti', 'U6-Pro', 'UBNT-U6P-8821',
        CURRENT_DATE - INTERVAL '150 days', 16900.00, CURRENT_DATE + INTERVAL '215 days',
        'Available', NULL,
        'Spare Wi-Fi 6 access point for conference wing.'
    ),
    (
        'ThinkPad T480 (Legacy)', 'AST-2012', 'Laptop', 'Lenovo', 'ThinkPad T480', 'PF1892AB',
        CURRENT_DATE - INTERVAL '1500 days', 84000.00, CURRENT_DATE - INTERVAL '405 days',
        'Retired', NULL,
        'Decommissioned after 4-year lifecycle.'
    )
ON CONFLICT (asset_id) DO NOTHING;

-- 3. Seed Subscriptions (9 subscriptions across categories, billing cycles, utilization levels, and statuses)
INSERT INTO subscriptions (
    subscription_name, service_provider, category, subscription_cost, billing_cycle,
    start_date, next_renewal_date, total_licenses, used_licenses, status, auto_renewal, notes
)
VALUES
    (
        'Google Workspace Business Plus', 'Google Cloud', 'Productivity Software', 28800.00, 'Monthly',
        CURRENT_DATE - INTERVAL '180 days', CURRENT_DATE + INTERVAL '12 days',
        20, 17, 'Active', TRUE, 'Core company email, Drive, and Meet.'
    ),
    (
        'AWS Production Infrastructure', 'Amazon Web Services', 'Cloud Infrastructure', 145000.00, 'Monthly',
        CURRENT_DATE - INTERVAL '365 days', CURRENT_DATE + INTERVAL '18 days',
        5, 5, 'Active', TRUE, 'Primary cloud hosting, RDS, and S3.'
    ),
    (
        'GitHub Enterprise Cloud', 'GitHub', 'Developer Tools', 72000.00, 'Quarterly',
        CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE + INTERVAL '22 days',
        25, 19, 'Active', TRUE, 'Source control and CI/CD runners.'
    ),
    (
        'ChatGPT Enterprise', 'OpenAI', 'Artificial Intelligence', 64000.00, 'Monthly',
        CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE + INTERVAL '5 days',
        20, 8, 'Active', TRUE, 'Low utilization (40%) — review seat allocation before renewal.'
    ),
    (
        'Figma Organization', 'Figma', 'Productivity Software', 108000.00, 'Half-Yearly',
        CURRENT_DATE - INTERVAL '120 days', CURRENT_DATE + INTERVAL '60 days',
        15, 6, 'Active', TRUE, 'Design & prototyping seats; 9 unused licenses.'
    ),
    (
        '1Password Business', '1Password', 'Security', 96000.00, 'Yearly',
        CURRENT_DATE - INTERVAL '300 days', CURRENT_DATE + INTERVAL '65 days',
        30, 24, 'Active', TRUE, 'Organization-wide password & secrets vault.'
    ),
    (
        'Slack Pro', 'Salesforce', 'Communication', 16500.00, 'Monthly',
        CURRENT_DATE - INTERVAL '210 days', CURRENT_DATE + INTERVAL '27 days',
        25, 22, 'Active', TRUE, 'Internal team messaging.'
    ),
    (
        'Cloudflare Registrar & DNS', 'Cloudflare', 'Domain and Hosting', 42000.00, 'Yearly',
        CURRENT_DATE - INTERVAL '340 days', CURRENT_DATE + INTERVAL '25 days',
        10, 4, 'Active', FALSE, 'Domain renewals & WAF; manual renewal review.'
    ),
    (
        'Legacy Jira Server Add-on', 'Atlassian', 'Developer Tools', 36000.00, 'Quarterly',
        CURRENT_DATE - INTERVAL '200 days', CURRENT_DATE - INTERVAL '20 days',
        15, 0, 'Cancelled', FALSE, 'Migrated to Linear; excluded from recurring spend.'
    ),
    (
        'Zoom Workplace Pro', 'Zoom', 'Communication', 18000.00, 'Yearly',
        CURRENT_DATE - INTERVAL '370 days', CURRENT_DATE - INTERVAL '5 days',
        10, 0, 'Expired', FALSE, 'Expired 5 days ago; pending renewal decision.'
    );

-- 4. Seed Initial Activity Logs
INSERT INTO activity_logs (entity_type, entity_id, action, description)
VALUES
    ('asset', 1, 'ASSIGNED', 'Assigned MacBook Pro 16 M3 Pro (AST-2001) to Aarav Mehta'),
    ('subscription', 4, 'CREATED', 'Added ChatGPT Enterprise subscription (20 licenses)'),
    ('asset', 10, 'UPDATED', 'Marked HP EliteBook 840 G9 (AST-2010) as Under Maintenance'),
    ('employee', 6, 'UPDATED', 'Updated Kavita Sharma (EMP-1006) status to Inactive');
