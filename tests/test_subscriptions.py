def test_subscription_validation_rules(client):
    # Valid creation
    resp = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Linear Workspace",
            "service_provider": "Linear",
            "category": "Developer Tools",
            "subscription_cost": "24000.00",
            "billing_cycle": "Quarterly",
            "start_date": "2026-01-01",
            "next_renewal_date": "2026-04-01",
            "total_licenses": 20,
            "used_licenses": 8,
            "status": "Active",
            "auto_renewal": True,
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["monthly_equivalent_cost"] == "8000.00"
    assert data["annual_equivalent_cost"] == "96000.00"
    assert data["unused_licenses"] == 12
    assert data["license_utilization_pct"] == "40.00"
    assert data["low_utilization"] is True
    assert data["monthly_unused_license_cost"] == "4800.00"

    # Used licenses > total licenses
    bad_used = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Bad Sub",
            "service_provider": "Vendor",
            "category": "Other",
            "subscription_cost": "1000.00",
            "billing_cycle": "Monthly",
            "start_date": "2026-01-01",
            "next_renewal_date": "2026-02-01",
            "total_licenses": 5,
            "used_licenses": 6,
        },
    )
    assert bad_used.status_code == 422

    # Next renewal before start date
    bad_dates = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Bad Dates",
            "service_provider": "Vendor",
            "category": "Other",
            "subscription_cost": "1000.00",
            "billing_cycle": "Monthly",
            "start_date": "2026-05-01",
            "next_renewal_date": "2026-04-01",
            "total_licenses": 5,
            "used_licenses": 2,
        },
    )
    assert bad_dates.status_code == 422

    # Cost <= 0
    bad_cost = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Zero Cost",
            "service_provider": "Vendor",
            "category": "Other",
            "subscription_cost": "0",
            "billing_cycle": "Monthly",
            "start_date": "2026-01-01",
            "next_renewal_date": "2026-02-01",
            "total_licenses": 5,
            "used_licenses": 2,
        },
    )
    assert bad_cost.status_code == 422


def test_subscription_renewal_and_cancelled_rule(client):
    created = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Notion Enterprise",
            "service_provider": "Notion",
            "category": "Productivity Software",
            "subscription_cost": "60000.00",
            "billing_cycle": "Half-Yearly",
            "start_date": "2026-01-15",
            "next_renewal_date": "2026-07-15",
            "total_licenses": 30,
            "used_licenses": 24,
            "status": "Active",
        },
    ).json()

    renewed = client.post(f"/subscriptions/{created['id']}/renew")
    assert renewed.status_code == 200
    assert renewed.json()["next_renewal_date"] == "2027-01-15"

    # Cancelled subscription cannot be renewed
    client.patch(f"/subscriptions/{created['id']}", json={"status": "Cancelled"})
    cancelled_renew = client.post(f"/subscriptions/{created['id']}/renew")
    assert cancelled_renew.status_code == 400
