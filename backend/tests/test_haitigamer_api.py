"""Backend tests for HaitiGamer Coin Exchange API."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://haiti-gaming-shop.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@haitigamer.ht"
ADMIN_PASSWORD = "Admin2026!"


# ---------- Health ----------
def test_health():
    r = requests.get(f"{API}/health", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert "time" in data


# ---------- Games ----------
def test_list_games_returns_six_with_merchant():
    r = requests.get(f"{API}/games", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert "games" in data and "merchant" in data
    slugs = {g["slug"] for g in data["games"]}
    assert slugs == {"efootball", "fifa", "freefire", "pubg", "mobilelegends", "callofduty"}
    assert len(data["games"]) == 6
    for g in data["games"]:
        assert isinstance(g["packages"], list) and len(g["packages"]) > 0
        assert isinstance(g["account_fields"], list)
    assert "moncash" in data["merchant"] and "natcash" in data["merchant"]
    assert data["merchant"]["moncash"].startswith("+509")
    assert data["merchant"]["natcash"].startswith("+509")


def test_get_game_efootball():
    r = requests.get(f"{API}/games/efootball", timeout=15)
    assert r.status_code == 200
    g = r.json()
    assert g["slug"] == "efootball"
    assert g["name"] == "eFootball"
    assert any(p["id"] == "ef-100" for p in g["packages"])


def test_get_game_invalid_slug():
    r = requests.get(f"{API}/games/doesnotexist", timeout=15)
    assert r.status_code == 404


# ---------- Auth ----------
@pytest.fixture(scope="module")
def new_user():
    suffix = uuid.uuid4().hex[:8]
    return {
        "name": "TEST_User",
        "email": f"test_{suffix}@example.com",
        "password": "Test1234",
    }


@pytest.fixture(scope="module")
def user_session(new_user):
    s = requests.Session()
    r = s.post(f"{API}/auth/register", json=new_user, timeout=15)
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["role"] == "admin"
    assert "access_token" in s.cookies
    return s


def test_register_creates_user_and_sets_cookie(new_user):
    s = requests.Session()
    r = s.post(f"{API}/auth/register", json={
        "name": "TEST_RegOnly",
        "email": f"reg_{uuid.uuid4().hex[:8]}@example.com",
        "password": "Test1234",
    }, timeout=15)
    assert r.status_code == 200
    body = r.json()
    assert body["role"] == "user"
    assert "id" in body and "created_at" in body
    assert "access_token" in s.cookies
    # cookie httpOnly verification via Set-Cookie header
    set_cookie = r.headers.get("set-cookie", "").lower()
    assert "httponly" in set_cookie


def test_register_existing_email_returns_400(user_session, new_user):
    r = requests.post(f"{API}/auth/register", json=new_user, timeout=15)
    assert r.status_code == 400


def test_login_admin_success():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200
    assert r.json()["role"] == "admin"
    assert "access_token" in s.cookies


def test_login_wrong_password():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong!"}, timeout=15)
    assert r.status_code == 401


def test_me_with_cookie(user_session, new_user):
    r = user_session.get(f"{API}/auth/me", timeout=15)
    assert r.status_code == 200
    assert r.json()["email"] == new_user["email"].lower()


def test_me_without_cookie():
    r = requests.get(f"{API}/auth/me", timeout=15)
    assert r.status_code == 401


def test_logout_clears_cookie(user_session):
    s = requests.Session()
    s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert "access_token" in s.cookies
    r = s.post(f"{API}/auth/logout", timeout=15)
    assert r.status_code == 200
    # After logout, cookie should be cleared - me should fail
    r2 = s.get(f"{API}/auth/me", timeout=15)
    assert r2.status_code == 401


# ---------- Orders ----------
SAMPLE_ORDER = {
    "game_slug": "efootball",
    "package_id": "ef-100",
    "game_account": {"konami_id": "test123", "platform": "Mobile"},
    "payment_method": "moncash",
    "payer_phone": "+509 1234 5678",
    "transaction_id": "TX123ABC",
}


@pytest.fixture(scope="module")
def created_order(user_session):
    r = user_session.post(f"{API}/orders", json=SAMPLE_ORDER, timeout=15)
    assert r.status_code == 200, r.text
    return r.json()


def test_create_order_valid(created_order):
    o = created_order
    assert o["status"] == "verifying"
    assert o["ref"].startswith("HG-")
    assert o["game_slug"] == "efootball"
    assert o["package_id"] == "ef-100"
    assert o["price_htg"] == 250


def test_create_order_invalid_game_slug(user_session):
    bad = dict(SAMPLE_ORDER, game_slug="nope")
    r = user_session.post(f"{API}/orders", json=bad, timeout=15)
    assert r.status_code == 404


def test_create_order_invalid_payment_method(user_session):
    bad = dict(SAMPLE_ORDER, payment_method="paypal")
    r = user_session.post(f"{API}/orders", json=bad, timeout=15)
    assert r.status_code == 400


def test_create_order_unauthenticated():
    r = requests.post(f"{API}/orders", json=SAMPLE_ORDER, timeout=15)
    assert r.status_code == 401


def test_orders_mine(user_session, created_order):
    r = user_session.get(f"{API}/orders/mine", timeout=15)
    assert r.status_code == 200
    orders = r.json()
    assert isinstance(orders, list)
    assert any(o["id"] == created_order["id"] for o in orders)


# ---------- Admin ----------
def test_admin_orders_with_admin(admin_session, created_order):
    r = admin_session.get(f"{API}/admin/orders", timeout=15)
    assert r.status_code == 200
    orders = r.json()
    assert isinstance(orders, list)
    assert any(o["id"] == created_order["id"] for o in orders)


def test_admin_orders_status_filter(admin_session):
    r = admin_session.get(f"{API}/admin/orders", params={"status_filter": "verifying"}, timeout=15)
    assert r.status_code == 200
    for o in r.json():
        assert o["status"] == "verifying"


def test_admin_orders_forbidden_for_user(user_session):
    r = user_session.get(f"{API}/admin/orders", timeout=15)
    assert r.status_code == 403


def test_admin_stats(admin_session):
    r = admin_session.get(f"{API}/admin/stats", timeout=15)
    assert r.status_code == 200
    s = r.json()
    assert "total" in s and "revenue_htg" in s and "by_status" in s
    assert isinstance(s["by_status"], dict)
    assert s["total"] >= 1


def test_admin_update_order_to_delivered(admin_session, created_order):
    oid = created_order["id"]
    r = admin_session.patch(f"{API}/admin/orders/{oid}", json={"status": "delivered", "admin_note": "ok"}, timeout=15)
    assert r.status_code == 200
    assert r.json()["status"] == "delivered"


def test_admin_update_order_invalid_status(admin_session, created_order):
    oid = created_order["id"]
    r = admin_session.patch(f"{API}/admin/orders/{oid}", json={"status": "weird"}, timeout=15)
    assert r.status_code == 400


def test_admin_update_order_not_found(admin_session):
    r = admin_session.patch(f"{API}/admin/orders/{uuid.uuid4()}", json={"status": "delivered"}, timeout=15)
    assert r.status_code == 404
