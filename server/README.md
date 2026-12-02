# Mini Gumroad backend

FastAPI + SQLite. **No account, no keys and no `.env` are needed.** Data lives in `server/data.db` and uploaded files in `server/uploads/`.

## Run it

From the `server/` folder:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python seed.py                     # creates the schema + demo data, prints the demo login
.venv/bin/uvicorn main:app --port 8000       # API on http://localhost:8000
```

Demo login (also printed by the seed): `demo@minigumroad.dev` / `demo1234`. The seed is safe to run again; it resets the demo creator's data.

Optional: set `JWT_SECRET` to change the token signing secret (default `sprint-zero-dev-secret`).

## Files

- `main.py` - the app, CORS for `http://localhost:5173`, routers
- `db.py` - SQLite connection and schema (created automatically on start)
- `auth.py` - bcrypt passwords, 7-day JWTs, the "must be logged in" check
- `errors.py` - every error is `{ "error": "...", "message": "..." }`
- `routes/` - one file per area: `auth_routes.py`, `products.py`, `public.py`, `sales.py`
- `seed.py` - demo creator Sandip Test, three products with real files, four purchases

Endpoints are documented in `docs/api-contract.md`.
