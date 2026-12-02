# Sprint Zero — Scope

## Reference

- **Company URL:** https://gumroad.com/
- **Repo URL:** https://github.com/antiwork/gumroad

## Build configuration

- **Project type:** web-app
- **Stack profile:** python-react
- **Data layer:** local

A React+Vite UI talking to a FastAPI backend, with data and auth stored locally in SQLite (no external account needed).

## Build level

**MVP**

Real auth and real persisted data, with the create-sell-buy loop working end-to-end; no polish beyond that.

## Core loop

A creator lists a digital product (name, description, price, file) and gets a public product page. A buyer opens that page, completes a mock checkout, and can download the file, while the sale appears on the creator's sales dashboard.

## Excludes

- Real payments (Stripe, PayPal) — checkout is mocked
- Email and newsletters (audience emails, workflows)
- Affiliates and discount codes
- Subscriptions and memberships — one-time purchases only

## Assumptions made during scoping

- [ASSUMED] Scoping was collected via a structured multiple-choice prompt rather than a free-text paragraph; the options chosen map directly to the fields above.
- [ASSUMED] Buyers check out with an email address and do not need an account; the creator side requires auth.
- [ASSUMED] Product "files" are stored on local disk next to the SQLite database, which is fine for a local demo.
