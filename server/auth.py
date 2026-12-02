"""Password hashing, JWT issuing and the current-user dependency."""
import os
import warnings
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Request

from db import connect
from errors import unauthorized

JWT_SECRET = os.environ.get("JWT_SECRET", "sprint-zero-dev-secret")
TOKEN_DAYS = 7

# The baked-in dev secret is shorter than PyJWT recommends; fine for a local demo.
warnings.filterwarnings("ignore", category=jwt.warnings.InsecureKeyLengthWarning)


def hash_password(password):
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def check_password(password, password_hash):
    return bcrypt.checkpw(password.encode(), password_hash.encode())


def create_token(user_id):
    expires = datetime.now(timezone.utc) + timedelta(days=TOKEN_DAYS)
    return jwt.encode({"sub": user_id, "exp": expires}, JWT_SECRET, algorithm="HS256")


def public_user(row):
    return {"id": row["id"], "name": row["name"], "email": row["email"], "created_at": row["created_at"]}


def current_user(request: Request):
    """FastAPI dependency: returns the signed-in user row, or raises 401."""
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        raise unauthorized()
    try:
        payload = jwt.decode(header[7:].strip(), JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise unauthorized()
    with connect() as conn:
        user = conn.execute("SELECT * FROM users WHERE id = ?", (payload.get("sub"),)).fetchone()
    if user is None:
        raise unauthorized()
    return user
