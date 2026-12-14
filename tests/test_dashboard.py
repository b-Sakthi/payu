from datetime import date, timedelta


def test_dashboard_metrics_and_exclusions(client):
    today = date.today()

    # Create 1 active employee
    emp = client.post(
        "/employees",
        json={
            "employee_name": "Dev User",
            "employee_id": "EMP-701",
            "email": "dev701@example.in",
            "department": "Engineering",
        },
    ).json()

    # Create 2 assets: 1 assigned with warranty expiring in 10 days, 1 available with warranty in 100 days
    a1 = client.post(
        "/assets",
        json={
            "asset_name": "Laptop A",
            "asset_id": "AST-701",
            "category": "Laptop",
            "brand": "Apple",
            "model": "MBP",
            "serial_number": "SN701",
            "purchase_date": str(today - timedelta(days=355)),
            "purchase_price": "200000.00",
            "warranty_expiry_date": str(today + timedelta(days=10)),
        },
    ).json()
    client.post(f"/assets/{a1['id']}/assign", json={"employee_id": emp["id"]})

    client.post(
        "/assets",
        json={
            "asset_name": "Monitor B",
            "asset_id": "AST-702",
            "category": "Monitor",
            "brand": "Dell",
            "model": "U2723QE",
            "serial_number": "SN702",
            "purchase_date": str(today - timedelta(days=30)),
            "purchase_price": "50000.00",
            "warranty_expiry_date": str(today + timedelta(days=100)),
        },
    )

    # Active Monthly subscription renewing in 5 days (10 total, 4 used => 6 unused, 40% util)
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "Active AI Tool",
            "service_provider": "OpenAI",
            "category": "Artificial Intelligence",
            "subscription_cost": "10000.00",
            "billing_cycle": "Monthly",
            "start_date": str(today - timedelta(days=25)),
            "next_renewal_date": str(today + timedelta(days=5)),
            "total_licenses": 10,
            "used_licenses": 4,
            "status": "Active",
        },
    )

    # Cancelled subscription (MUST be excluded from recurring expenses)
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "Cancelled Tool",
            "service_provider": "OldCo",
            "category": "Other",
            "subscription_cost": "50000.00",
            "billing_cycle": "Monthly",
            "start_date": str(today - timedelta(days=60)),
            "next_renewal_date": str(today + timedelta(days=10)),
            "total_licenses": 10,
            "used_licenses": 0,
            "status": "Cancelled",
        },
    )

    # Expired subscription (MUST be excluded from recurring expenses)
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "Expired Tool",
            "service_provider": "OldCo",
            "category": "Other",
            "subscription_cost": "30000.00",
            "billing_cycle": "Monthly",
            "start_date": str(today - timedelta(days=90)),
            "next_renewal_date": str(today - timedelta(days=5)),
            "total_licenses": 5,
            "used_licenses": 0,
            "status": "Expired",
        },
    )

    summary = client.get("/dashboard/summary").json()
    assert summary["total_assets"] == 2
    assert summary["assigned_assets"] == 1
    assert summary["available_assets"] == 1
    assert summary["total_asset_purchase_value"] == "250000.00"
    assert summary["active_subscriptions"] == 1
    assert summary["monthly_subscription_expenses"] == "10000.00"
    assert summary["annual_subscription_expenses"] == "120000.00"
    assert summary["renewals_within_30_days"] == 1
    assert summary["warranties_expiring_within_30_days"] == 1
    assert summary["unused_software_licenses"] == 6
    assert summary["estimated_monthly_unused_license_cost"] == "6000.00"

    expenses = client.get("/dashboard/expenses").json()
    assert expenses["total_monthly_expenses"] == "10000.00"
    assert expenses["low_utilization_count"] == 1

    upcoming = client.get("/dashboard/upcoming-renewals?days=30").json()
    assert len(upcoming["upcoming_subscriptions"]) == 1
    assert len(upcoming["expiring_warranties"]) == 1
