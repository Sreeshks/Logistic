import uuid
from fastapi.testclient import TestClient

from app.main import app


def get_auth_header(client: TestClient) -> dict[str, str]:
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@logistics.com", "password": "AdminPassword123!"},
    ).json()
    token = login_res["data"]["tokens"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_public_order_tracking() -> None:
    with TestClient(app) as client:
        # Test tracking with nonexistent tracking number
        res = client.get("/api/v1/public/orders/track/NONEXISTENT-999999")
        assert res.status_code == 200
        data = res.json()
        assert data["success"] is False
        assert data["data"]["found"] is False


def test_public_tracking_toggle() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/public/orders/tracking-toggle")
        assert res.status_code == 200
        assert "show_tracking" in res.json()["data"]


def test_admin_order_crud_flow() -> None:
    with TestClient(app) as client:
        headers = get_auth_header(client)
        tracking_num = f"TEST-{uuid.uuid4().hex[:6].upper()}"

        # 1. Create order
        create_payload = {
            "tracking_number": tracking_num,
            "sender_name": "Test Shipper",
            "recipient_name": "Test Consignee",
            "origin": "Muscat, Oman",
            "destination": "Mumbai, India",
            "service_type": "Air Cargo",
            "status": "PENDING",
            "current_location": "Muscat Airport Cargo Depot",
            "estimated_delivery": "Within 3 days",
            "notes": "Automated test shipment",
        }
        create_res = client.post("/api/v1/admin/orders", json=create_payload, headers=headers)
        assert create_res.status_code == 201
        order_id = create_res.json()["data"]["id"]

        # 2. Public tracking check
        track_res = client.get(f"/api/v1/public/orders/track/{tracking_num}")
        assert track_res.status_code == 200
        assert track_res.json()["data"]["found"] is True
        assert track_res.json()["data"]["tracking_number"] == tracking_num
        assert track_res.json()["data"]["status"] == "PENDING"

        # 3. Update status
        status_res = client.patch(
            f"/api/v1/admin/orders/{order_id}/status",
            json={"status": "IN_TRANSIT", "current_location": "In Flight EK-512", "notes": "Departed"},
            headers=headers,
        )
        assert status_res.status_code == 200
        assert status_res.json()["data"]["status"] == "IN_TRANSIT"

        # 4. Clean up / delete order
        del_res = client.delete(f"/api/v1/admin/orders/{order_id}", headers=headers)
        assert del_res.status_code == 200
