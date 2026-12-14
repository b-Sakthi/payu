from datetime import date, timedelta


def test_asset_lifecycle_status_history(client):
    asset = client.post(
        "/assets",
        json={
            "asset_name": "ThinkPad T14",
            "asset_id": "AST-801",
            "category": "Laptop",
            "brand": "Lenovo",
            "model": "T14 Gen 4",
            "serial_number": "SN-801",
            "purchase_date": "2026-01-15",
            "purchase_price": "115000.00",
            "warranty_expiry_date": "2028-01-15",
        },
    ).json()

    # Transition Available -> Under Maintenance -> Available -> Retired
    res1 = client.patch(
        f"/assets/{asset['id']}/status",
        json={"status": "Under Maintenance", "changed_by": "Priya IT", "notes": "Keyboard check"},
    )
    assert res1.status_code == 200
    assert res1.json()["status"] == "Under Maintenance"

    res2 = client.patch(
        f"/assets/{asset['id']}/status",
        json={"status": "Available", "changed_by": "Priya IT", "notes": "Repaired"},
    )
    assert res2.status_code == 200

    res3 = client.patch(
        f"/assets/{asset['id']}/status",
        json={"status": "Retired", "changed_by": "IT Lead", "notes": "End of life"},
    )
    assert res3.status_code == 200

    history = client.get(f"/assets/{asset['id']}/history").json()
    assert len(history) == 4  # Initial + 3 transitions
    assert history[0]["new_status"] == "Retired"
    assert history[0]["previous_status"] == "Available"
    assert history[0]["changed_by"] == "IT Lead"


def test_subscription_renewal_alert_buckets_and_filters(client):
    today = date.today()

    def create_sub(name, days_offset, status="Active"):
        return client.post(
            "/subscriptions",
            json={
                "subscription_name": name,
                "service_provider": "Vendor",
                "category": "Developer Tools",
                "subscription_cost": "10000.00",
                "billing_cycle": "Monthly",
                "start_date": str(today - timedelta(days=30)),
                "next_renewal_date": str(today + timedelta(days=days_offset)),
                "total_licenses": 10,
                "used_licenses": 5,
                "status": status,
            },
        )

    assert create_sub("Sub 5d", 5).status_code == 201
    assert create_sub("Sub 12d", 12).status_code == 201
    assert create_sub("Sub 25d", 25).status_code == 201
    assert create_sub("Sub 60d", 60).status_code == 201
    assert create_sub("Sub Expired", -4, status="Expired").status_code == 201

    alerts = client.get("/dashboard/upcoming-renewals?days=30").json()
    assert len(alerts["expiring_7_days"]) == 1
    assert len(alerts["expiring_15_days"]) == 2
    assert len(alerts["expiring_30_days"]) == 3
    assert len(alerts["expired_subscriptions"]) == 1

    # Filter endpoints
    assert client.get("/subscriptions?renewal_status=expiring_7").json()["total"] == 1
    assert client.get("/subscriptions?renewal_status=expiring_15").json()["total"] == 2
    assert client.get("/subscriptions?renewal_status=expiring_30").json()["total"] == 3
    assert client.get("/subscriptions?renewal_status=expired").json()["total"] == 1
    assert client.get("/subscriptions?renewal_status=ok").json()["total"] == 1


def test_employee_asset_assignment_and_return_history(client):
    emp = client.post(
        "/employees",
        json={
            "employee_name": "Ritu Sen",
            "employee_id": "EMP-801",
            "email": "ritu.sen@example.in",
            "department": "Engineering",
        },
    ).json()

    asset = client.post(
        "/assets",
        json={
            "asset_name": "Dell XPS 15",
            "asset_id": "AST-802",
            "category": "Laptop",
            "brand": "Dell",
            "model": "XPS 9530",
            "serial_number": "SN-802",
            "purchase_date": "2026-02-01",
            "purchase_price": "185000.00",
            "warranty_expiry_date": "2028-02-01",
        },
    ).json()

    # Assign
    assign_res = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": emp["id"], "assigned_by": "Admin A", "notes": "Onboarding kit"},
    )
    assert assign_res.status_code == 200

    # Check active history
    hist_active = client.get(f"/employees/{emp['id']}/asset-history").json()
    assert len(hist_active) == 1
    assert hist_active[0]["is_active"] is True
    assert hist_active[0]["assigned_by"] == "Admin A"
    assert hist_active[0]["returned_at"] is None

    # Unassign (return)
    unassign_res = client.post(
        f"/assets/{asset['id']}/unassign",
        json={"returned_by": "Admin B", "notes": "Upgraded device"},
    )
    assert unassign_res.status_code == 200
    assert unassign_res.json()["status"] == "Available"

    # Check returned history
    emp_detail = client.get(f"/employees/{emp['id']}").json()
    assert emp_detail["assigned_assets_count"] == 0
    assert len(emp_detail["asset_history"]) == 1
    assert emp_detail["asset_history"][0]["is_active"] is False
    assert emp_detail["asset_history"][0]["returned_by"] == "Admin B"
    assert emp_detail["asset_history"][0]["returned_at"] is not None


def test_csv_and_pdf_report_exports(client):
    today = date.today()
    client.post(
        "/assets",
        json={
            "asset_name": "MacBook Air M3",
            "asset_id": "AST-803",
            "category": "Laptop",
            "brand": "Apple",
            "model": "MBA 15",
            "serial_number": "SN-803",
            "purchase_date": str(today - timedelta(days=10)),
            "purchase_price": "135000.00",
            "warranty_expiry_date": str(today + timedelta(days=355)),
        },
    )
    client.post(
        "/subscriptions",
        json={
            "subscription_name": "Vercel Pro",
            "service_provider": "Vercel",
            "category": "Cloud Infrastructure",
            "subscription_cost": "12000.00",
            "billing_cycle": "Monthly",
            "start_date": str(today - timedelta(days=15)),
            "next_renewal_date": str(today + timedelta(days=15)),
            "total_licenses": 10,
            "used_licenses": 8,
            "status": "Active",
        },
    )

    # Summary endpoint
    summary = client.get("/reports/summary").json()
    assert summary["total_assets"] == 1
    assert summary["total_asset_value"] == "135000.00"
    assert summary["monthly_subscription_spend"] == "12000.00"

    # CSV exports
    assets_csv = client.get("/reports/assets/export?format=csv")
    assert assets_csv.status_code == 200
    assert "text/csv" in assets_csv.headers["content-type"]
    assert "AST-803" in assets_csv.text
    assert "135000.00" in assets_csv.text

    subs_csv = client.get("/reports/subscriptions/export?format=csv")
    assert subs_csv.status_code == 200
    assert "Vercel Pro" in subs_csv.text

    exp_csv = client.get("/reports/expenses/export?format=csv")
    assert exp_csv.status_code == 200
    assert "Cloud Infrastructure" in exp_csv.text
    assert "144000.00" in exp_csv.text

    # Date filter excluding everything
    future_start = str(today + timedelta(days=30))
    empty_csv = client.get(f"/reports/assets/export?format=csv&start_date={future_start}")
    assert empty_csv.status_code == 200
    assert "AST-803" not in empty_csv.text

    # PDF exports
    assets_pdf = client.get("/reports/assets/export?format=pdf")
    assert assets_pdf.status_code == 200
    assert assets_pdf.headers["content-type"] == "application/pdf"
    assert assets_pdf.content.startswith(b"%PDF-")

    exp_pdf = client.get("/reports/expenses/export?format=pdf")
    assert exp_pdf.status_code == 200
    assert exp_pdf.content.startswith(b"%PDF-")
