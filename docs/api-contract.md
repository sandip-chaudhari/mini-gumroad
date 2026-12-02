# API contract

_Sprint Zero build. Stack: python-react (FastAPI + React/Vite). Data layer: local (SQLite + self-issued JWT). Level: MVP._

## Auth

The backend exposes `POST /auth/signup`, `POST /auth/login` and `GET /auth/me`. Signup and login return `{ access_token, user }`. The access token is a JWT (HS256) that the backend signs with `JWT_SECRET` from the environment, which defaults to `"sprint-zero-dev-secret"` so nothing needs configuring. Tokens expire after 7 days.

The client stores `access_token` in `localStorage` and sends it as `Authorization: Bearer <token>` on every protected call. Logging out is client-side only: the client deletes the stored token. There is no logout endpoint.

A missing, invalid or expired token on a protected route returns `401` with `{ "error": "unauthorized", "message": "Please log in." }`.

Every product belongs to the authenticated user (its creator). `GET /products` and `GET /sales` return only the current user's records. Get, update, publish, unpublish and delete check ownership first. Another user's product returns `404`, not `403`, so ids cannot be probed.

Routes under `/public/*` need no auth. They serve buyers.

## Base URL

`http://localhost:8000` (python-react backend). The frontend runs on `http://localhost:5173`. The backend must allow CORS from `http://localhost:5173`, including the `Authorization` header.

## Entities

- `User`: a creator account (`id`, `name`, `email`, `password_hash`, `created_at`). The password hash is never returned.
- `Product`: a digital product a creator sells (`id`, `user_id`, `name`, `description`, `price_cents`, `slug`, `published`, `file_name`, `file_path`, `file_size_bytes`, `created_at`, `updated_at`). `file_path` and `user_id` are never returned.
- `Purchase`: one buyer buying one product (`id`, `product_id`, `buyer_email`, `amount_cents`, `token`, `created_at`). `amount_cents` is copied from the product's price at the moment of purchase and never changes.

### Product object (creator view)

Returned by every `/products` endpoint:

```json
{
  "id": "6f1c2a9e-3b7d-4e21-9a55-0c8d7e4b1f23",
  "name": "Line Icons Pro",
  "description": "240 hand-drawn line icons in Figma and SVG, on a 24px grid.",
  "price_cents": 1900,
  "slug": "line-icons-pro-x7k2",
  "published": true,
  "file_name": "line-icons-pro.zip",
  "file_size_bytes": 4821337,
  "sales_count": 3,
  "revenue_cents": 5700,
  "created_at": "2026-11-20T14:02:11Z",
  "updated_at": "2026-11-21T09:15:40Z"
}
```

## Endpoints

### POST /auth/signup

**Purpose:** create a creator account and sign in.
**Auth:** public
**Request body:**
```json
{ "name": "Sandip Test", "email": "priya@pixelandpine.studio", "password": "figmaforever" }
```
**Response:** `201 Created`
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "b2d4e8f0-1a3c-4b5d-8e7f-9a0b1c2d3e4f", "name": "Sandip Test", "email": "priya@pixelandpine.studio", "created_at": "2026-11-20T13:58:02Z" }
}
```
**Error responses:**
- `400` `{ "error": "validation_error", "message": "Password must be at least 8 characters" }`. Also used for a missing name or a malformed email ("Enter a valid email").
- `409` `{ "error": "email_taken", "message": "Email is already registered" }`
**Notes:** emails are lowercased and trimmed before saving and comparing. Passwords are hashed with bcrypt.

### POST /auth/login

**Purpose:** sign in an existing creator.
**Auth:** public
**Request body:**
```json
{ "email": "priya@pixelandpine.studio", "password": "figmaforever" }
```
**Response:** `200 OK`, with the same shape as signup: `{ "access_token": "...", "user": { ... } }`
**Error responses:**
- `401` `{ "error": "invalid_credentials", "message": "Invalid email or password" }`. Used for both an unknown email and a wrong password.

### GET /auth/me

**Purpose:** return the signed-in user. The frontend uses it to restore a session on reload.
**Auth:** required
**Request body:** none
**Response:** `200 OK`
```json
{ "user": { "id": "b2d4e8f0-1a3c-4b5d-8e7f-9a0b1c2d3e4f", "name": "Sandip Test", "email": "priya@pixelandpine.studio", "created_at": "2026-11-20T13:58:02Z" } }
```
**Error responses:** `401` unauthorized.

### GET /products

**Purpose:** list the current creator's products, newest first.
**Auth:** required
**Request body:** none
**Response:** `200 OK`
```json
{ "products": [ { "...": "Product object, as above" } ] }
```
**Notes:** each product includes `sales_count` and `revenue_cents`, computed from its purchases. An empty list is `{ "products": [] }`.

### POST /products

**Purpose:** create a product (as a draft) with its downloadable file.
**Auth:** required
**Request body:** **`multipart/form-data`** (the one exception to "all bodies are JSON"):
- `name` (text, required, 1 to 120 characters)
- `description` (text, optional, may be empty)
- `price_cents` (text holding an integer, required, 0 or more). The frontend converts the dollars field, for example `"19"` to `1900` or `"4.99"` to `499`.
- `file` (file, required, 25 MB or smaller)

**Response:** `201 Created` with the Product object: `published: false`, `sales_count: 0`, `revenue_cents: 0`.
**Error responses:**
- `400` `{ "error": "validation_error", "message": "Name and file are required" }`
- `400` `{ "error": "validation_error", "message": "Price must be 0 or more" }`
- `413` `{ "error": "file_too_large", "message": "File must be 25 MB or smaller" }`
**Notes:** the slug is the name slugified, plus `-` and 4 random lowercase letters or digits (for example `line-icons-pro-x7k2`). It is generated once and does not change when the product is renamed, so shared links keep working. The file is saved under `server/uploads/` with a random filename, and the original filename is kept in `file_name`.

### GET /products/{id}

**Purpose:** fetch one of my products (for the edit screen).
**Auth:** required
**Response:** `200 OK` with the Product object.
**Error responses:** `404` `{ "error": "not_found", "message": "Product not found" }`. Also returned when the product belongs to someone else.

### PUT /products/{id}

**Purpose:** update a product's name, description, price and, optionally, its file.
**Auth:** required
**Request body:** **`multipart/form-data`** with the same fields as POST, all optional. Fields that are left out stay unchanged. Sending `file` replaces the stored file.
**Response:** `200 OK` with the updated Product object.
**Error responses:** `400` validation_error (same messages as POST), `413` file_too_large, `404` not_found.
**Notes:** changing `price_cents` never changes existing purchases' `amount_cents`.

### POST /products/{id}/publish

**Purpose:** make a product live and purchasable.
**Auth:** required
**Request body:** none
**Response:** `200 OK` with the Product object, `published: true`.
**Error responses:** `404` not_found.
**Notes:** idempotent.

### POST /products/{id}/unpublish

**Purpose:** take a product offline. Existing buyers keep download access.
**Auth:** required
**Request body:** none
**Response:** `200 OK` with the Product object, `published: false`.
**Error responses:** `404` not_found.
**Notes:** idempotent.

### DELETE /products/{id}

**Purpose:** delete a product that has never sold.
**Auth:** required
**Response:** `204 No Content`. The stored file is removed too.
**Error responses:**
- `404` not_found
- `409` `{ "error": "has_sales", "message": "Products with sales can't be deleted. Unpublish it instead." }`

### GET /public/products/{slug}

**Purpose:** the buyer-facing product page.
**Auth:** public
**Response:** `200 OK`
```json
{
  "slug": "line-icons-pro-x7k2",
  "name": "Line Icons Pro",
  "description": "240 hand-drawn line icons in Figma and SVG, on a 24px grid.",
  "price_cents": 1900,
  "creator_name": "Sandip Test"
}
```
**Error responses:** `404` `{ "error": "not_found", "message": "This product is not available" }`. Returned both for unknown slugs and for draft products.
**Notes:** never exposes the file, the file name, the product id or the sales figures.

### POST /public/products/{slug}/purchase

**Purpose:** simulated checkout. Records a purchase and returns its download token.
**Auth:** public
**Request body:**
```json
{ "email": "marcus.oyelaran@gmail.com" }
```
**Response:** `201 Created` with a Purchase object (see the next endpoint).
**Error responses:**
- `400` `{ "error": "validation_error", "message": "Enter a valid email" }`
- `404` `{ "error": "not_found", "message": "This product is not available" }` (unknown or draft)
**Notes:** no payment is taken and the call always succeeds for a valid email on a published product. `amount_cents` is the product's current `price_cents`. `token` is a random URL-safe string of at least 32 characters (for example from `secrets.token_urlsafe(24)`). Buying the same product twice with the same email creates two purchases.

### GET /public/purchases/{token}

**Purpose:** the buyer's success and download page data.
**Auth:** public (the token is the proof of purchase)
**Response:** `200 OK`
```json
{
  "token": "Qm9vS2VlcGVyX3RvXzEyMzQ1Njc4OTBhYmNkZWZn",
  "product_name": "Line Icons Pro",
  "product_slug": "line-icons-pro-x7k2",
  "creator_name": "Sandip Test",
  "buyer_email": "marcus.oyelaran@gmail.com",
  "amount_cents": 1900,
  "file_name": "line-icons-pro.zip",
  "created_at": "2026-11-21T18:44:09Z"
}
```
**Error responses:** `404` `{ "error": "not_found", "message": "Purchase not found" }`
**Notes:** still works after the product is unpublished or edited.

### GET /public/purchases/{token}/download

**Purpose:** download the purchased file.
**Auth:** public (token)
**Response:** `200 OK` with the raw file bytes (not JSON), `Content-Disposition: attachment; filename="<file_name>"` and a suitable `Content-Type` (`application/octet-stream` is fine).
**Error responses:** `404` JSON `{ "error": "not_found", "message": "Purchase not found" }`
**Notes:** the frontend links to this URL directly (`<a href="http://localhost:8000/public/purchases/{token}/download">`). It is not fetched with JavaScript. It always serves the product's current file.

### GET /sales

**Purpose:** the creator's sales list and totals.
**Auth:** required
**Response:** `200 OK`
```json
{
  "total_revenue_cents": 5700,
  "sales_count": 3,
  "sales": [
    {
      "id": "c4a1e7d2-55b0-4f3e-a2c9-7d16e8b0f4aa",
      "product_id": "6f1c2a9e-3b7d-4e21-9a55-0c8d7e4b1f23",
      "product_name": "Line Icons Pro",
      "buyer_email": "marcus.oyelaran@gmail.com",
      "amount_cents": 1900,
      "created_at": "2026-11-21T18:44:09Z"
    }
  ]
}
```
**Notes:** sales are newest first and include only purchases of products owned by the current user. `total_revenue_cents` is the sum of `amount_cents`. An empty result is `{ "total_revenue_cents": 0, "sales_count": 0, "sales": [] }`.

### GET /

**Purpose:** health check, used by launch scripts.
**Auth:** public
**Response:** `200 OK` `{ "status": "ok", "app": "mini-gumroad" }`

## Conventions

- All request and response bodies are JSON, except `POST /products` and `PUT /products/{id}` (multipart upload) and `GET /public/purchases/{token}/download` (raw file).
- Timestamps are ISO 8601 UTC strings with a `Z` suffix (for example `"2026-11-21T18:44:09Z"`).
- IDs are UUID v4 strings.
- Money is always an integer number of cents (`price_cents`, `amount_cents`, `revenue_cents`). The frontend formats it as `$19.00`.
- The backend never returns `user_id`, `password_hash` or `file_path`.
- `POST` that creates something returns `201 Created` with the created resource. Action endpoints (`/publish`, `/unpublish`) and `/auth/login` return `200 OK`.
- `PUT` returns `200 OK` with the updated resource.
- `DELETE` returns `204 No Content`.
- Every error uses the shape `{ "error": "short_code", "message": "Human readable." }`. The `message` strings in this contract are shown to users as written, so keep them exact. FastAPI's default `422` validation responses must be converted to `400` with this shape.

## Seed data

`seed.py` creates the schema if it is missing, then (idempotently) creates:

- The demo creator **Sandip Test**, `demo@minigumroad.dev`, password `demo1234`, with three products: "Line Icons Pro" ($19, published), "Freelance Contract Kit" ($12, published) and "Notion Client Portal Template" ($0, draft). Each has a small real text or zip file in `server/uploads/`.
- Four purchases on the published products from realistic buyer emails, spread over the past week, so the sales page is not empty.

The seed prints the demo email and password to stdout.

## What agents must NOT do

- Do not add or remove endpoints without updating this file first.
- Do not change response shapes. The frontend and backend engineers build against this document in parallel, and shape drift breaks the build.
- Do not skip JWT verification on protected routes.
