"""GET /sales: the creator's sales list and totals."""
from fastapi import APIRouter, Depends

from auth import current_user
from db import connect

router = APIRouter()


@router.get("/sales")
def list_sales(user=Depends(current_user)):
    with connect() as conn:
        rows = conn.execute(
            """SELECT s.id, s.product_id, p.name AS product_name, s.buyer_email, s.amount_cents, s.created_at
               FROM purchases s JOIN products p ON p.id = s.product_id
               WHERE p.user_id = ?
               ORDER BY s.created_at DESC, s.rowid DESC""",
            (user["id"],),
        ).fetchall()
    sales = [dict(r) for r in rows]
    return {
        "total_revenue_cents": sum(s["amount_cents"] for s in sales),
        "sales_count": len(sales),
        "sales": sales,
    }
