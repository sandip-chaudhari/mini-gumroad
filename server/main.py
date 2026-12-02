"""Mini Gumroad API. Run with: uvicorn main:app --port 8000"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from db import init_schema
from errors import install_error_handlers
from routes import auth_routes, products, public, sales

init_schema()

app = FastAPI(title="Mini Gumroad")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)
install_error_handlers(app)

app.include_router(auth_routes.router)
app.include_router(products.router)
app.include_router(public.router)
app.include_router(sales.router)


@app.get("/")
def health():
    return {"status": "ok", "app": "mini-gumroad"}
