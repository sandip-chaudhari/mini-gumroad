"""Seed the demo creator, three products with real files, and four purchases.

Safe to run again: it deletes the demo creator's data and recreates it.
Run with: python seed.py
"""
import io
import secrets
import uuid
import zipfile
from datetime import datetime, timedelta, timezone

from auth import hash_password
from db import UPLOADS_DIR, connect, init_schema, iso

DEMO_EMAIL = "demo@minigumroad.dev"
DEMO_PASSWORD = "demo1234"

SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5">{}</svg>\n'
ICONS = {
    "home.svg": '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    "search.svg": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    "heart.svg": '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    "mail.svg": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
}


def zip_bytes(files):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as z:
        for name, content in files.items():
            z.writestr(name, content)
    return buffer.getvalue()


def product_files():
    icons = {f"line-icons-pro/{n}": SVG.format(body) for n, body in ICONS.items()}
    icons["line-icons-pro/README.txt"] = "Line Icons Pro sampler. 24px grid, 1.5px stroke. Licensed for commercial use.\n"
    contracts = {
        "freelance-contract-kit/project-agreement.md": "# Project agreement\n\nThis agreement is between the Client and the Freelancer...\n\n## Scope of work\n\n## Payment terms\n\nNet 15, 50% deposit before work begins.\n",
        "freelance-contract-kit/nda.md": "# Mutual non-disclosure agreement\n\nBoth parties agree to keep confidential information private for two years.\n",
        "freelance-contract-kit/invoice-template.md": "# Invoice\n\n| Item | Hours | Rate | Total |\n|------|-------|------|-------|\n",
    }
    notion = (
        "Notion Client Portal Template\n\n"
        "1. Open the link below while signed in to Notion.\n"
        "2. Click Duplicate in the top-right corner.\n"
        "3. Share the duplicated page with your client as a guest.\n\n"
        "Sections included: Project overview, Timeline, Deliverables, Feedback log, Invoices.\n"
    )
    return {
        "line-icons-pro.zip": zip_bytes(icons),
        "freelance-contract-kit.zip": zip_bytes(contracts),
        "notion-client-portal-template.txt": notion.encode(),
    }


PRODUCTS = [
    # (name, description, price_cents, slug, published, file_name, created days ago)
    ("Line Icons Pro", "240 hand-drawn line icons in Figma and SVG, on a 24px grid.", 1900,
     "line-icons-pro-x7k2", True, "line-icons-pro.zip", 9),
    ("Freelance Contract Kit", "Plain-English project agreement, NDA and invoice templates for freelance designers.", 1200,
     "freelance-contract-kit-m3p8", True, "freelance-contract-kit.zip", 8),
    ("Notion Client Portal Template", "A shareable Notion workspace to keep client timelines, files and feedback in one place.", 0,
     "notion-client-portal-template-q9d4", False, "notion-client-portal-template.txt", 2),
]

PURCHASES = [
    # (product slug, buyer email, days ago, hours ago)
    ("line-icons-pro-x7k2", "marcus.oyelaran@gmail.com", 6, 3),
    ("freelance-contract-kit-m3p8", "hannah.lindqvist@outlook.com", 4, 7),
    ("line-icons-pro-x7k2", "diego@brightloopdesign.co", 2, 5),
    ("line-icons-pro-x7k2", "aiko.tanaka@fastmail.com", 0, 2),
]


def remove_demo_data(conn):
    user = conn.execute("SELECT id FROM users WHERE email = ?", (DEMO_EMAIL,)).fetchone()
    if user is None:
        return
    for (path,) in conn.execute("SELECT file_path FROM products WHERE user_id = ?", (user["id"],)).fetchall():
        (UPLOADS_DIR / path).unlink(missing_ok=True)
    conn.execute("DELETE FROM purchases WHERE product_id IN (SELECT id FROM products WHERE user_id = ?)", (user["id"],))
    conn.execute("DELETE FROM products WHERE user_id = ?", (user["id"],))
    conn.execute("DELETE FROM users WHERE id = ?", (user["id"],))


def seed():
    init_schema()
    now = datetime.now(timezone.utc).replace(microsecond=0)
    files = product_files()
    with connect() as conn:
        remove_demo_data(conn)

        user_id = str(uuid.uuid4())
        conn.execute(
            "INSERT INTO users (id, name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
            (user_id, "Sandip Test", DEMO_EMAIL, hash_password(DEMO_PASSWORD), iso(now - timedelta(days=10))),
        )

        product_ids, prices = {}, {}
        for name, description, price, slug, published, file_name, days in PRODUCTS:
            stored_name = uuid.uuid4().hex
            (UPLOADS_DIR / stored_name).write_bytes(files[file_name])
            created = iso(now - timedelta(days=days))
            product_id = str(uuid.uuid4())
            conn.execute(
                """INSERT INTO products (id, user_id, name, description, price_cents, slug, published,
                       file_name, file_path, file_size_bytes, created_at, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (product_id, user_id, name, description, price, slug, int(published),
                 file_name, stored_name, len(files[file_name]), created, created),
            )
            product_ids[slug], prices[slug] = product_id, price

        for slug, email, days, hours in PURCHASES:
            conn.execute(
                "INSERT INTO purchases (id, product_id, buyer_email, amount_cents, token, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), product_ids[slug], email, prices[slug], secrets.token_urlsafe(32),
                 iso(now - timedelta(days=days, hours=hours))),
            )

    print("Seeded Mini Gumroad: 1 creator, 3 products, 4 purchases.")
    print(f"Demo login  email: {DEMO_EMAIL}  password: {DEMO_PASSWORD}")


if __name__ == "__main__":
    seed()
