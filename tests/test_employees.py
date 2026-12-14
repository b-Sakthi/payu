def test_create_and_list_employees(client):
    resp = client.post(
        "/employees",
        json={
            "employee_name": "Ananya Verma",
            "employee_id": "EMP-501",
            "email": "ananya@example.in",
            "department": "Engineering",
            "employment_status": "Active",
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["employee_id"] == "EMP-501"
    assert data["employment_status"] == "Active"

    list_resp = client.get("/employees?department=Engineering&search=Ananya")
    assert list_resp.status_code == 200
    assert list_resp.json()["total"] == 1


def test_duplicate_employee_id_and_email_rejected(client):
    payload = {
        "employee_name": "Karan Gill",
        "employee_id": "EMP-502",
        "email": "karan@example.in",
        "department": "Product",
    }
    assert client.post("/employees", json=payload).status_code == 201

    # Duplicate employee_id
    dup_id = {**payload, "email": "other@example.in"}
    assert client.post("/employees", json=dup_id).status_code == 409

    # Duplicate email (case-insensitive)
    dup_email = {**payload, "employee_id": "EMP-503", "email": "KARAN@example.in"}
    assert client.post("/employees", json=dup_email).status_code == 409


def test_update_employee_status(client):
    created = client.post(
        "/employees",
        json={
            "employee_name": "Meera Rao",
            "employee_id": "EMP-504",
            "email": "meera@example.in",
            "department": "Finance",
        },
    ).json()

    patch_resp = client.patch(
        f"/employees/{created['id']}",
        json={"employment_status": "Inactive", "department": "Operations"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["employment_status"] == "Inactive"
    assert patch_resp.json()["department"] == "Operations"
