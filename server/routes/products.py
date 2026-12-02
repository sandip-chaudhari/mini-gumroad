"""The creator's products: list, create, read, update, publish, unpublish, delete."""
import re
import secrets
import string
import uuid

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse, Response

from auth import current_user
from db import UPLOADS_DIR, connect, now_iso
from errors import ApiError, validation

router = APIRouter(prefix="/products")

MAX_FILE_BYTES = 25 * 1024 * 1024

# Product columns plus sales figures computed from purchases. Never selects user_id or file_path.
PRODUCT_SELECT = """
SELECT p.id, p.name, p.description, p.price_cents, p.slug, p.published, p.file_name,
       p.file_size_bytes, p.created_at, p.updated_at,
       COUNT(s.id) AS sales_count, COALESCE(SUM(s.amount_cents), 0) AS revenue_cents
FROM products p LEFT JOIN purchases s ON s.product_id = p.id
"""


def to_json(row):
    product = dict(row)
    product["published"] = bool(product["published"])
    return product


def load_owned(conn, product_id, user_id):
    row = conn.execute(
        PRODUCT_SELECT + " WHERE p.id = ? AND p.user_id = ? GROUP BY p.id", (product_id, user_id)
    ).fetchone()
    if row is None:
        raise ApiError(404, "not_found", "Product not found")
    return to_json(row)


def make_slug(conn, name):
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "product"
    alphabet = string.ascii_lowercase + string.digits
    while True:
        slug = base + "-" + "".join(secrets.choice(alphabet) for _ in range(4))
        if not conn.execute("SELECT 1 FROM products WHERE slug = ?", (slug,)).fetchone():
            return slug


def parse_price(raw):
    try:
        price = int(str(raw).strip())
    except ValueError:
        raise validation("Price must be 0 or more")
    if price < 0:
        raise validation("Price must be 0 or more")
    return price


async def save_upload(upload):
    """Write an uploaded file to uploads/ under a random name. Returns (stored name, size)."""
    data = await upload.read()
    if len(data) > MAX_FILE_BYTES:
        raise ApiError(413, "file_too_large", "File must be 25 MB or smaller")
    stored_name = uuid.uuid4().hex
    UPLOADS_DIR.mkdir(exist_ok=True)
    (UPLOADS_DIR / stored_name).write_bytes(data)
    return stored_name, len(data)


def remove_file(path):
    try:
        UPLOADS_DIR.joinpath(path).unlink()
    except (FileNotFoundError, OSError):
        pass


def is_file(value):
    return hasattr(value, "filename") and hasattr(value, "read") and bool(value.filename)


@router.get("")
def list_products(user=Depends(current_user)):
    with connect() as conn:
        rows = conn.execute(
            PRODUCT_SELECT + " WHERE p.user_id = ? GROUP BY p.id ORDER BY p.created_at DESC, p.rowid DESC",
            (user["id"],),
        ).fetchall()
    return {"products": [to_json(r) for r in rows]}


@router.post("")
async def create_product(request: Request, user=Depends(current_user)):
    form = await request.form()
    name = (form.get("name") or "").strip() if isinstance(form.get("name"), str) else ""
    upload = form.get("file")
    if not name or not is_file(upload):
        raise validation("Name and file are required")
    if len(name) > 120:
        raise validation("Name must be 120 characters or fewer")
    price = parse_price(form.get("price_cents") if isinstance(form.get("price_cents"), str) else "")
    description = form.get("description") if isinstance(form.get("description"), str) else ""

    path, size = await save_upload(upload)
    now = now_iso()
    product_id = str(uuid.uuid4())
    with connect() as conn:
        conn.execute(
            """INSERT INTO products (id, user_id, name, description, price_cents, slug, published,
                   file_name, file_path, file_size_bytes, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)""",
            (product_id, user["id"], name, description, price, make_slug(conn, name),
             upload.filename, path, size, now, now),
        )
        product = load_owned(conn, product_id, user["id"])
    return JSONResponse(product, status_code=201)


@router.get("/{product_id}")
def get_product(product_id: str, user=Depends(current_user)):
    with connect() as conn:
        return load_owned(conn, product_id, user["id"])


@router.put("/{product_id}")
async def update_product(product_id: str, request: Request, user=Depends(current_user)):
    with connect() as conn:
        load_owned(conn, product_id, user["id"])

    form = await request.form()
    changes = {}
    if "name" in form:
        name = form["name"].strip() if isinstance(form["name"], str) else ""
        if not name:
            raise validation("Name and file are required")
        if len(name) > 120:
            raise validation("Name must be 120 characters or fewer")
        changes["name"] = name
    if "description" in form and isinstance(form["description"], str):
        changes["description"] = form["description"]
    if "price_cents" in form:
        changes["price_cents"] = parse_price(form["price_cents"] if isinstance(form["price_cents"], str) else "")

    upload = form.get("file")
    old_path = None
    if is_file(upload):
        path, size = await save_upload(upload)
        changes.update(file_name=upload.filename, file_path=path, file_size_bytes=size)

    with connect() as conn:
        if "file_path" in changes:
            old_path = conn.execute("SELECT file_path FROM products WHERE id = ?", (product_id,)).fetchone()[0]
        changes["updated_at"] = now_iso()
        assignments = ", ".join(f"{column} = ?" for column in changes)
        conn.execute(f"UPDATE products SET {assignments} WHERE id = ?", (*changes.values(), product_id))
        product = load_owned(conn, product_id, user["id"])
    if old_path:
        remove_file(old_path)
    return product


def set_published(product_id, user, published):
    with connect() as conn:
        load_owned(conn, product_id, user["id"])
        conn.execute(
            "UPDATE products SET published = ?, updated_at = ? WHERE id = ?",
            (1 if published else 0, now_iso(), product_id),
        )
        return load_owned(conn, product_id, user["id"])


@router.post("/{product_id}/publish")
def publish(product_id: str, user=Depends(current_user)):
    return set_published(product_id, user, True)


@router.post("/{product_id}/unpublish")
def unpublish(product_id: str, user=Depends(current_user)):
    return set_published(product_id, user, False)


@router.delete("/{product_id}")
def delete_product(product_id: str, user=Depends(current_user)):
    with connect() as conn:
        product = load_owned(conn, product_id, user["id"])
        if product["sales_count"] > 0:
            raise ApiError(409, "has_sales", "Products with sales can't be deleted. Unpublish it instead.")
        path = conn.execute("SELECT file_path FROM products WHERE id = ?", (product_id,)).fetchone()[0]
        conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
    remove_file(path)
    return Response(status_code=204)
