def _create_employee(client, emp_id="EMP-901", email="emp901@example.in", status="Active"):
    return client.post(
        "/employees",
        json={
            "employee_name": "Test Employee",
            "employee_id": emp_id,
            "email": email,
            "department": "Engineering",
            "employment_status": status,
        },
    ).json()


def _create_asset(client, asset_id="AST-901", price="150000.00"):
    return client.post(
        "/assets",
        json={
            "asset_name": "MacBook Pro 14",
            "asset_id": asset_id,
            "category": "Laptop",
            "brand": "Apple",
            "model": "MacBook Pro 14 M3",
            "serial_number": "SN-901",
            "purchase_date": "2026-01-10",
            "purchase_price": price,
            "warranty_expiry_date": "2027-01-10",
        },
    )


def test_asset_creation_and_validation(client):
    resp = _create_asset(client)
    assert resp.status_code == 201
    data = resp.json()
    assert data["status"] == "Available"
    assert data["assigned_employee_id"] is None

    # Duplicate asset_id
    assert _create_asset(client).status_code == 409

    # Price <= 0
    bad_price = _create_asset(client, asset_id="AST-902", price="0")
    assert bad_price.status_code == 422

    # Warranty expiry before purchase date
    bad_dates = client.post(
        "/assets",
        json={
            "asset_name": "Monitor",
            "asset_id": "AST-903",
            "category": "Monitor",
            "brand": "Dell",
            "model": "U2723QE",
            "serial_number": "SN-903",
            "purchase_date": "2026-05-01",
            "purchase_price": "50000.00",
            "warranty_expiry_date": "2026-04-01",
        },
    )
    assert bad_dates.status_code == 422


def test_asset_assignment_and_unassignment_rules(client):
    active_emp = _create_employee(client, "EMP-901", "active@example.in", "Active")
    inactive_emp = _create_employee(client, "EMP-902", "inactive@example.in", "Inactive")
    second_emp = _create_employee(client, "EMP-903", "second@example.in", "Active")

    asset = _create_asset(client, "AST-910").json()

    # Cannot assign to inactive employee
    res_inactive = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": inactive_emp["id"]},
    )
    assert res_inactive.status_code == 400

    # Assign to active employee
    res_assign = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": active_emp["id"]},
    )
    assert res_assign.status_code == 200
    assert res_assign.json()["status"] == "Assigned"
    assert res_assign.json()["assigned_employee_id"] == active_emp["id"]

    # Cannot assign an already assigned asset to another employee
    res_double = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": second_emp["id"]},
    )
    assert res_double.status_code == 400

    # Unassign -> returns to Available
    res_unassign = client.post(f"/assets/{asset['id']}/unassign")
    assert res_unassign.status_code == 200
    assert res_unassign.json()["status"] == "Available"
    assert res_unassign.json()["assigned_employee_id"] is None

    # Mark Under Maintenance -> cannot assign
    client.patch(f"/assets/{asset['id']}", json={"status": "Under Maintenance"})
    res_maint = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": active_emp["id"]},
    )
    assert res_maint.status_code == 400

    # Mark Retired -> cannot assign
    client.patch(f"/assets/{asset['id']}", json={"status": "Retired"})
    res_ret = client.post(
        f"/assets/{asset['id']}/assign",
        json={"employee_id": active_emp["id"]},
    )
    assert res_ret.status_code == 400
