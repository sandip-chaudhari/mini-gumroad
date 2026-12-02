# Mini Gumroad

A small, working version of [Gumroad](https://gumroad.com/)'s main idea. A creator uploads a digital file, sets a price and shares a link. A buyer opens the link, goes through a mock checkout and downloads the file. The sale then shows up on the creator's sales dashboard.

The project was generated with **[Sprint Zero](../sprint-zero/README.md)**, a Claude Code kit in which a team of sub-agents handles scoping, research, the PRD and API contract, parallel backend and frontend builds, and QA. It was built at **MVP** level with the `python-react` stack and the `local` data layer, so **you don't need an account, API keys or a `.env` file**.

---

## What it does

**Creators** (need an account)
- Sign up, log in and log out. Sessions use JWTs and survive page reloads.
- Create a product with a name, description, USD price (which can be $0) and one downloadable file.
- Edit, publish, unpublish or delete products. A product can only be deleted if it has no sales.
- Get a public link for each product: `/p/<slug>`.
- See sales (buyer email, product, amount, date), total revenue and per-product sales counts.

**Buyers** (no account needed)
- Open a product link and see the name, description, price and creator.
- Check out with just an email address. Payment is simulated and always succeeds.
- Download the file right away, and again later from their own download link: `/purchase/<token>`.

**Not included** (see [`docs/decisions.md`](docs/decisions.md) for the reasons): real payments, emails, affiliates or discount codes, subscriptions, payouts, tax, refunds, cover images, storefronts and analytics charts.

---

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite 5 + React Router 6 (`client/`, port **5173**) |
| Backend | FastAPI + Uvicorn (`server/`, port **8000**) |
| Data | SQLite (`server/data.db`) with uploaded files on local disk (`server/uploads/`) |
| Auth | bcrypt password hashes and 7-day JWTs |

---

## Prerequisites

- **Python 3.10+**
- **Node.js 18+** and npm

---

## Getting started

The backend and frontend each need their own terminal.

### 1. Start the backend (terminal 1)

```bash
cd server
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python seed.py                 # creates the schema and demo data, then prints the demo login
.venv/bin/uvicorn main:app --port 8000   # add --reload for auto-restart while developing
```

To check that it's running, open <http://localhost:8000/>, which should return `{"status":"ok","app":"mini-gumroad"}`. FastAPI's interactive docs are at <http://localhost:8000/docs>.

> **Run `seed.py` on a fresh clone.** `data.db` is committed but the files in `uploads/` are gitignored. Seeding recreates the demo products along with their files. You can run it as many times as you like: it only resets the demo creator's data.

### 2. Start the frontend (terminal 2)

```bash
cd client
npm install
npm run dev
```

Then open **<http://localhost:5173>**.

### 3. Log in with the demo account

| Email | Password |
|---|---|
| `demo@minigumroad.dev` | `demo1234` |

The demo creator has three products:

| Product | Price | Status | Public link |
|---|---|---|---|
| Line Icons Pro | $19 | Published | <http://localhost:5173/p/line-icons-pro-x7k2> |
| Freelance Contract Kit | $12 | Published | <http://localhost:5173/p/freelance-contract-kit-m3p8> |
| Notion Client Portal Template | $0 | Draft | — |

The account also has four existing sales, so the sales page isn't empty.

---

## Walking through the main flow

1. Log in as the demo creator, or sign up as a new one.
2. **Dashboard → New product**: enter a name, description and price, upload a file, then save and publish.
3. Copy the product's public link and open it in a private or incognito window.
4. Click **Buy**, enter any email address and confirm the payment.
5. Download the file from the success page.
6. Go back to the creator's **Sales** page. The new sale and the updated revenue total appear there.

---

## Configuration

| Setting | Where | Default |
|---|---|---|
| JWT signing secret | `JWT_SECRET` environment variable | `sprint-zero-dev-secret` |
| API base URL | `client/src/api/client.js` (`API_BASE`) | `http://localhost:8000` |
| Allowed CORS origin | `server/main.py` | `http://localhost:5173` |
| Frontend port | `client/vite.config.js` (`strictPort: true`) | `5173` |

The ports are fixed on purpose. If port 5173 is already taken, Vite stops with an error instead of switching to another port, because a different port would break CORS. Free the port, or change the Vite config and the CORS origin together.

---

## Tests

Start both servers and run the seed before running the tests.

```bash
# HTTP integration tests for every endpoint in docs/api-contract.md
node server/tests/integration.test.mjs

# Browser end-to-end test (sign up → create → publish → buy → download → sales)
# Needs a directory where the `playwright` package is installed
PLAYWRIGHT_DIR=/path/to/dir/with/node_modules/playwright node server/tests/e2e.mjs
```

---

## Project structure

```
mini-gumroad/
├── client/                  React + Vite frontend
│   └── src/
│       ├── api/client.js    the only place that calls the backend
│       ├── auth/            login, signup, session provider, route guard
│       ├── pages/           dashboard, product create/edit, sales, public product, purchase
│       ├── components/      header, product form, product row
│       └── lib/money.js     cents ↔ dollars formatting
├── server/                  FastAPI backend
│   ├── main.py              app, CORS, routers, health check
│   ├── db.py                SQLite connection and schema (created on startup)
│   ├── auth.py              bcrypt, JWTs, auth dependency
│   ├── errors.py            consistent { error, message } error responses
│   ├── validate.py          input validation
│   ├── routes/              auth_routes, products, public, sales
│   ├── seed.py              demo creator, products, files and purchases
│   ├── tests/               integration + e2e tests
│   ├── data.db              SQLite database
│   └── uploads/             product files (gitignored)
└── docs/                    Sprint Zero spec set
```

---

## Documentation

Sprint Zero generated these documents before any code was written. The code is built to match them.

| Doc | What's in it |
|---|---|
| [`docs/scope.md`](docs/scope.md) | Reference product, stack, build level, core loop, exclusions |
| [`docs/reference-brief.md`](docs/reference-brief.md) | Research notes on how Gumroad works |
| [`docs/prd.md`](docs/prd.md) | Problem, goals, personas, prioritised user stories |
| [`docs/user-stories.md`](docs/user-stories.md) | User stories with acceptance criteria |
| [`docs/api-contract.md`](docs/api-contract.md) | Every endpoint, request/response shape and error, plus the seed data |
| [`docs/decisions.md`](docs/decisions.md) | What was cut or simplified compared to Gumroad, and why |

---

## Troubleshooting

- **`Port 5173 is in use`**: stop the other Vite process with `lsof -ti:5173 | xargs kill`. Don't move the frontend to another port unless you also update the CORS origin.
- **CORS errors or "Failed to fetch" in the browser**: make sure the backend is running on port 8000 and the frontend is on `http://localhost:5173`, not `127.0.0.1`.
- **Downloads of demo products return 404**: the files in `uploads/` are missing. Run `.venv/bin/python seed.py` again.
- **Starting from a completely clean slate**: stop the backend, delete `server/data.db` and everything in `server/uploads/` except `.gitkeep`, then run the seed again.
