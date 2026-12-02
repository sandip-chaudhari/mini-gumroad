"""POST /auth/signup, POST /auth/login, GET /auth/me"""
import uuid

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from auth import check_password, create_token, current_user, hash_password, public_user
from db import connect, now_iso
from errors import ApiError, validation
from validate import clean_email, is_email, json_body, text

router = APIRouter(prefix="/auth")


@router.post("/signup")
async def signup(request: Request):
    body = await json_body(request)
    name, email = text(body.get("name")), clean_email(body.get("email"))
    password = body.get("password") if isinstance(body.get("password"), str) else ""

    if not name:
        raise validation("Name is required")
    if len(name) > 120:
        raise validation("Name must be 120 characters or fewer")
    if not is_email(email):
        raise validation("Enter a valid email")
    if len(password) < 8:
        raise validation("Password must be at least 8 characters")

    with connect() as conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise ApiError(409, "email_taken", "Email is already registered")
        user_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
            (user_id, name, email, hash_password(password), now_iso()),
        )
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

    return JSONResponse({"access_token": create_token(user_id), "user": public_user(user)}, status_code=201)


@router.post("/login")
async def login(request: Request):
    body = await json_body(request)
    email = clean_email(body.get("email"))
    password = body.get("password") if isinstance(body.get("password"), str) else ""

    with connect() as conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if user is None or not check_password(password, user["password_hash"]):
        raise ApiError(401, "invalid_credentials", "Invalid email or password")

    return {"access_token": create_token(user["id"]), "user": public_user(user)}


@router.get("/me")
def me(user=Depends(current_user)):
    return {"user": public_user(user)}
