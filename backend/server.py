from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("server")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@example.com").lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")
MERCHANT_MONCASH = os.environ.get("MERCHANT_MONCASH", "+509 0000 0000")
MERCHANT_NATCASH = os.environ.get("MERCHANT_NATCASH", "+509 0000 0000")
JWT_ALGO = "HS256"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Haitian Gamer Coin Exchange")
api = APIRouter(prefix="/api")


# ------------- utils -------------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )


def clear_auth_cookie(response: Response):
    response.delete_cookie("access_token", path="/")


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin privileges required")
    return user


# ------------- models -------------
class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: str
    created_at: str


class Package(BaseModel):
    id: str
    label: str
    amount: int
    price_htg: int
    price_usd: float
    popular: bool = False


class Game(BaseModel):
    slug: str
    name: str
    currency: str
    tagline_fr: str
    tagline_kr: str
    image: str
    accent: str
    packages: List[Package]
    account_fields: List[dict]


class OrderIn(BaseModel):
    game_slug: str
    package_id: str
    game_account: dict  # {username, player_id, email, platform, etc.}
    payment_method: str  # "moncash" | "natcash"
    payer_phone: str
    transaction_id: str
    notes: Optional[str] = ""


class OrderStatusIn(BaseModel):
    status: str  # pending | verifying | processing | delivered | cancelled
    admin_note: Optional[str] = ""


# ------------- games catalog (served from code) -------------
GAMES_CATALOG = [
    {
        "slug": "efootball",
        "name": "eFootball",
        "currency": "eFootball Coins",
        "tagline_fr": "Signe les meilleurs joueurs avec tes Coins",
        "tagline_kr": "Siyen pi bon jwè yo ak Coins ou",
        "image": "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1200&q=80",
        "accent": "yellow",
        "account_fields": [
            {"key": "konami_id", "label_fr": "Konami ID", "label_kr": "Konami ID", "required": True},
            {"key": "platform", "label_fr": "Plateforme", "label_kr": "Platfòm", "required": True, "type": "select", "options": ["Mobile", "PS4/PS5", "Xbox", "Steam"]},
            {"key": "email", "label_fr": "Email du compte", "label_kr": "Imel kont lan", "required": False},
        ],
        "packages": [
            {"id": "ef-100", "label": "100 Coins", "amount": 100, "price_htg": 250, "price_usd": 1.9},
            {"id": "ef-500", "label": "500 Coins", "amount": 500, "price_htg": 1150, "price_usd": 8.9, "popular": True},
            {"id": "ef-1200", "label": "1200 Coins", "amount": 1200, "price_htg": 2600, "price_usd": 19.9},
            {"id": "ef-3000", "label": "3000 Coins", "amount": 3000, "price_htg": 6200, "price_usd": 47.9},
        ],
    },
    {
        "slug": "fifa",
        "name": "FIFA / EA FC",
        "currency": "FIFA Points",
        "tagline_fr": "Ouvre des packs et domine Ultimate Team",
        "tagline_kr": "Louvri pak ak domine Ultimate Team",
        "image": "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1200&q=80",
        "accent": "red",
        "account_fields": [
            {"key": "ea_id", "label_fr": "EA ID / Email", "label_kr": "EA ID / Imel", "required": True},
            {"key": "platform", "label_fr": "Plateforme", "label_kr": "Platfòm", "required": True, "type": "select", "options": ["PS5", "PS4", "Xbox Series", "Xbox One", "PC"]},
        ],
        "packages": [
            {"id": "fifa-500", "label": "500 FIFA Points", "amount": 500, "price_htg": 700, "price_usd": 5.3},
            {"id": "fifa-1050", "label": "1050 FIFA Points", "amount": 1050, "price_htg": 1400, "price_usd": 10.9, "popular": True},
            {"id": "fifa-2200", "label": "2200 FIFA Points", "amount": 2200, "price_htg": 2800, "price_usd": 21.5},
            {"id": "fifa-5900", "label": "5900 FIFA Points", "amount": 5900, "price_htg": 7000, "price_usd": 53.9},
        ],
    },
    {
        "slug": "freefire",
        "name": "Free Fire",
        "currency": "Diamonds",
        "tagline_fr": "Débloque les skins et les armes rares",
        "tagline_kr": "Debloke skin ak zam ki ra",
        "image": "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80",
        "accent": "yellow",
        "account_fields": [
            {"key": "player_id", "label_fr": "Player ID", "label_kr": "Player ID", "required": True},
            {"key": "nickname", "label_fr": "Pseudo en jeu", "label_kr": "Non nan jwèt la", "required": True},
        ],
        "packages": [
            {"id": "ff-100", "label": "100 Diamonds", "amount": 100, "price_htg": 180, "price_usd": 1.4},
            {"id": "ff-310", "label": "310 Diamonds", "amount": 310, "price_htg": 500, "price_usd": 3.9, "popular": True},
            {"id": "ff-520", "label": "520 Diamonds", "amount": 520, "price_htg": 800, "price_usd": 6.2},
            {"id": "ff-1080", "label": "1080 Diamonds", "amount": 1080, "price_htg": 1600, "price_usd": 12.3},
        ],
    },
    {
        "slug": "pubg",
        "name": "PUBG Mobile",
        "currency": "UC",
        "tagline_fr": "Royal Pass et skins légendaires",
        "tagline_kr": "Royal Pass ak skin lejand",
        "image": "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80",
        "accent": "red",
        "account_fields": [
            {"key": "character_id", "label_fr": "Character ID", "label_kr": "Character ID", "required": True},
            {"key": "server", "label_fr": "Serveur", "label_kr": "Sèvè", "required": True, "type": "select", "options": ["Global", "Asia", "Europe", "Middle East"]},
        ],
        "packages": [
            {"id": "pubg-60", "label": "60 UC", "amount": 60, "price_htg": 150, "price_usd": 1.1},
            {"id": "pubg-325", "label": "325 UC", "amount": 325, "price_htg": 700, "price_usd": 5.3, "popular": True},
            {"id": "pubg-660", "label": "660 UC", "amount": 660, "price_htg": 1400, "price_usd": 10.9},
            {"id": "pubg-1800", "label": "1800 UC", "amount": 1800, "price_htg": 3500, "price_usd": 26.9},
        ],
    },
    {
        "slug": "mobilelegends",
        "name": "Mobile Legends",
        "currency": "Diamonds",
        "tagline_fr": "Achète des héros et skins premium",
        "tagline_kr": "Achte ewo ak skin premye klas",
        "image": "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80",
        "accent": "yellow",
        "account_fields": [
            {"key": "user_id", "label_fr": "User ID", "label_kr": "User ID", "required": True},
            {"key": "zone_id", "label_fr": "Zone ID", "label_kr": "Zone ID", "required": True},
        ],
        "packages": [
            {"id": "ml-86", "label": "86 Diamonds", "amount": 86, "price_htg": 180, "price_usd": 1.4},
            {"id": "ml-172", "label": "172 Diamonds", "amount": 172, "price_htg": 350, "price_usd": 2.7, "popular": True},
            {"id": "ml-429", "label": "429 Diamonds", "amount": 429, "price_htg": 850, "price_usd": 6.5},
            {"id": "ml-875", "label": "875 Diamonds", "amount": 875, "price_htg": 1700, "price_usd": 13.1},
        ],
    },
    {
        "slug": "callofduty",
        "name": "Call of Duty Mobile",
        "currency": "CP",
        "tagline_fr": "Battle Pass et armes exclusives",
        "tagline_kr": "Battle Pass ak zam esklizif",
        "image": "https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1200&q=80",
        "accent": "red",
        "account_fields": [
            {"key": "cod_uid", "label_fr": "Activision / COD UID", "label_kr": "Activision / COD UID", "required": True},
        ],
        "packages": [
            {"id": "cod-80", "label": "80 CP", "amount": 80, "price_htg": 200, "price_usd": 1.5},
            {"id": "cod-400", "label": "400 CP", "amount": 400, "price_htg": 900, "price_usd": 6.9, "popular": True},
            {"id": "cod-800", "label": "800 CP", "amount": 800, "price_htg": 1700, "price_usd": 13.0},
        ],
    },
]


# ------------- auth endpoints -------------
@api.post("/auth/register", response_model=UserOut)
async def register(data: RegisterIn, response: Response):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Un compte existe déjà avec cet email")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "name": data.name,
        "email": email,
        "password_hash": hash_password(data.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email, "user")
    set_auth_cookie(response, token)
    return UserOut(id=user_id, name=data.name, email=email, role="user", created_at=doc["created_at"])


@api.post("/auth/login", response_model=UserOut)
async def login(data: LoginIn, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    token = create_access_token(user["id"], user["email"], user["role"])
    set_auth_cookie(response, token)
    return UserOut(id=user["id"], name=user["name"], email=user["email"], role=user["role"], created_at=user["created_at"])


@api.post("/auth/logout")
async def logout(response: Response):
    clear_auth_cookie(response)
    return {"ok": True}


@api.get("/auth/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return UserOut(**user)


# ------------- games -------------
@api.get("/games")
async def list_games():
    return {"games": GAMES_CATALOG, "merchant": {"moncash": MERCHANT_MONCASH, "natcash": MERCHANT_NATCASH}}


@api.get("/games/{slug}")
async def get_game(slug: str):
    for g in GAMES_CATALOG:
        if g["slug"] == slug:
            return g
    raise HTTPException(status_code=404, detail="Jeu introuvable")


# ------------- orders -------------
def _find_package(game_slug: str, package_id: str):
    for g in GAMES_CATALOG:
        if g["slug"] == game_slug:
            for p in g["packages"]:
                if p["id"] == package_id:
                    return g, p
    return None, None


@api.post("/orders")
async def create_order(data: OrderIn, user: dict = Depends(get_current_user)):
    game, pkg = _find_package(data.game_slug, data.package_id)
    if not game or not pkg:
        raise HTTPException(status_code=404, detail="Package introuvable")
    if data.payment_method not in ("moncash", "natcash"):
        raise HTTPException(status_code=400, detail="Méthode de paiement invalide")
    order_id = str(uuid.uuid4())
    short_ref = f"HG-{order_id[:8].upper()}"
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": order_id,
        "ref": short_ref,
        "user_id": user["id"],
        "user_email": user["email"],
        "user_name": user["name"],
        "game_slug": game["slug"],
        "game_name": game["name"],
        "package_id": pkg["id"],
        "package_label": pkg["label"],
        "amount": pkg["amount"],
        "price_htg": pkg["price_htg"],
        "price_usd": pkg["price_usd"],
        "game_account": data.game_account,
        "payment_method": data.payment_method,
        "payer_phone": data.payer_phone,
        "transaction_id": data.transaction_id,
        "notes": data.notes or "",
        "status": "verifying",  # pending | verifying | processing | delivered | cancelled
        "admin_note": "",
        "created_at": now,
        "updated_at": now,
    }
    await db.orders.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.get("/orders/mine")
async def my_orders(user: dict = Depends(get_current_user)):
    cursor = db.orders.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(500)


@api.get("/admin/orders")
async def admin_orders(status_filter: Optional[str] = None, _: dict = Depends(require_admin)):
    q = {}
    if status_filter and status_filter != "all":
        q["status"] = status_filter
    cursor = db.orders.find(q, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(1000)


@api.get("/admin/stats")
async def admin_stats(_: dict = Depends(require_admin)):
    pipeline = [{"$group": {"_id": "$status", "count": {"$sum": 1}, "revenue": {"$sum": "$price_htg"}}}]
    result = await db.orders.aggregate(pipeline).to_list(100)
    stats = {"total": 0, "revenue_htg": 0, "by_status": {}}
    for r in result:
        stats["by_status"][r["_id"]] = {"count": r["count"], "revenue_htg": r["revenue"]}
        stats["total"] += r["count"]
        if r["_id"] == "delivered":
            stats["revenue_htg"] += r["revenue"]
    return stats


@api.patch("/admin/orders/{order_id}")
async def update_order(order_id: str, data: OrderStatusIn, _: dict = Depends(require_admin)):
    allowed = {"pending", "verifying", "processing", "delivered", "cancelled"}
    if data.status not in allowed:
        raise HTTPException(status_code=400, detail="Statut invalide")
    update = {
        "status": data.status,
        "admin_note": data.admin_note or "",
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.orders.update_one({"id": order_id}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Commande introuvable")
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return order


@api.get("/health")
async def health():
    return {"status": "ok", "time": datetime.now(timezone.utc).isoformat()}


# ------------- startup -------------
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.orders.create_index("id", unique=True)
    await db.orders.create_index("user_id")
    await db.orders.create_index("status")
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        admin_id = str(uuid.uuid4())
        await db.users.insert_one({
            "id": admin_id,
            "name": "Admin",
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Admin seeded: %s", ADMIN_EMAIL)
    else:
        if not verify_password(ADMIN_PASSWORD, existing["password_hash"]):
            await db.users.update_one(
                {"email": ADMIN_EMAIL},
                {"$set": {"password_hash": hash_password(ADMIN_PASSWORD), "role": "admin"}},
            )
            logger.info("Admin password updated")


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # cookies work via same-origin proxy
    allow_methods=["*"],
    allow_headers=["*"],
)
