"""Buyer-facing routes. No auth: the slug or the purchase token is enough."""
import secrets
import uuid
from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.responses import FileResponse, JSONResponse

from db import UPLOADS_DIR, connect, now_iso
from errors import ApiError, validation
from validate import clean_email, is_email, json_body

router = APIRouter(prefix="/public")


def not_available():
    return ApiError(404, "not_found", "This product is not available")


def purchase_not_found():
    return ApiError(404, "not_found", "Purchase not found")


def published_product(conn, slug):
    row = conn.execute(
        """SELECT p.*, u.name AS creator_name FROM products p JOIN users u ON u.id = p.user_id
           WHERE p.slug = ? AND p.published = 1""",
        (slug,),
    ).fetchone()
    if row is None:
        raise not_available()
    return row


def find_purchase(conn, token):
    row = conn.execute(
        """SELECT s.*, p.name AS product_name, p.slug AS product_slug, p.file_name, p.file_path,
                  u.name AS creator_name
           FROM purchases s JOIN products p ON p.id = s.product_id JOIN users u ON u.id = p.user_id
           WHERE s.token = ?""",
        (token,),
    ).fetchone()
    if row is None:
        raise purchase_not_found()
    return row


def purchase_json(row):
    keys = ["token", "product_name", "product_slug", "creator_name", "buyer_email",
            "amount_cents", "file_name", "created_at"]
    return {key: row[key] for key in keys}


@router.get("/products/{slug}")
def public_product(slug: str):
    with connect() as conn:
        p = published_product(conn, slug)
    return {"slug": p["slug"], "name": p["name"], "description": p["description"],
            "price_cents": p["price_cents"], "creator_name": p["creator_name"]}


@router.post("/products/{slug}/purchase")
async def purchase(slug: str, request: Request):
    body = await json_body(request)
    email = clean_email(body.get("email"))
    with connect() as conn:
        product = published_product(conn, slug)
        if not is_email(email):
            raise validation("Enter a valid email")
        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO purchases (id, product_id, buyer_email, amount_cents, token, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid.uuid4()), product["id"], email, product["price_cents"], token, now_iso()),
        )
        row = find_purchase(conn, token)
    return JSONResponse(purchase_json(row), status_code=201)


@router.get("/purchases/{token}")
def get_purchase(token: str):
    with connect() as conn:
        return purchase_json(find_purchase(conn, token))


@router.get("/purchases/{token}/download")
def download(token: str):
    with connect() as conn:
        row = find_purchase(conn, token)
    path = UPLOADS_DIR.joinpath(row["file_path"])
    if not Path(path).is_file():
        raise purchase_not_found()
    return FileResponse(path, filename=row["file_name"], media_type="application/octet-stream")
