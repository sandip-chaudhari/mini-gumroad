# Decisions

_Sprint Zero build compared to Gumroad. Level: MVP._

## Why this document exists

We built Mini Gumroad, a small working version of Gumroad's central idea: a creator uploads a file, sets a price, shares a link, and a buyer pays and downloads. Gumroad itself is a decade-old platform with hundreds of features, most of them about moving real money safely around the world. This document lists what we left out or simplified, and why, so stakeholders can see exactly where the demo stops and the real product begins. Every cut ties back to one rule: at MVP level, only the create-sell-buy loop has to work end-to-end.

## Scope decisions

### Simulated checkout instead of real payments

- **Reference does:** charges cards and PayPal through Stripe and PayPal, as merchant of record.
- **We chose to:** use a "confirm payment" step that always succeeds and records the sale, with no card details collected.
- **Reason:** real payments are an explicit exclude in the scope. The loop is proven by the sale being recorded and the file being delivered, not by money moving.

### No receipt or marketing emails

- **Reference does:** sends receipt emails, broadcast posts and automated email workflows.
- **We chose to:** show the download link on the success page. Nothing is emailed.
- **Reason:** email and newsletters are an explicit exclude. An on-screen link delivers the file just as well for the core loop.

### No affiliates or discount codes

- **Reference does:** runs affiliate programmes with commission tracking, and offers percentage or fixed discount codes.
- **We chose to:** have none. The buyer always pays the listed price.
- **Reason:** explicit exclude in the scope.

### One-time purchases only

- **Reference does:** supports subscriptions, memberships, installment plans and pre-orders.
- **We chose to:** support only single, one-time purchases.
- **Reason:** subscriptions and memberships are an explicit exclude. Pre-orders and installment plans are left out with them because they depend on the same scheduled-charging machinery.

### No payouts, balances, tax or refunds

- **Reference does:** tracks seller balances, pays out to banks in dozens of countries, collects sales tax and VAT, and handles refunds and chargebacks.
- **We chose to:** show a revenue total on the sales dashboard and nothing more.
- **Reason:** with simulated payments there is no money to pay out, tax or refund. These features are outside the core loop.

### One file per product, stored on local disk

- **Reference does:** supports several files per product, folders, streaming video, PDF stamping and cloud storage.
- **We chose to:** allow one downloadable file per product, saved on the local machine.
- **Reason:** one file is enough to prove delivery works. Local storage keeps the zero-setup promise of the local data layer.

### Single price, USD only

- **Reference does:** offers pay-what-you-want pricing, variants and tiers, multiple currencies and purchasing-power pricing.
- **We chose to:** give each product one fixed USD price, which can be $0.
- **Reason:** the core loop needs a price, not a pricing engine. Pay-what-you-want is the first candidate for v2.

### Guest checkout only, with no buyer library

- **Reference does:** lets buyers with accounts see everything they have bought in a library, alongside guest checkout.
- **We chose to:** have guest checkout by email only. Access to the file is through the purchase's unique download link.
- **Reason:** guest checkout is the shortest path from link to file, and it matches how most Gumroad buyers actually buy. A library adds a second account type the core loop does not need.

### No storefront, profile or Discover marketplace

- **Reference does:** gives creators a customisable profile page and custom domains, and lists products in a site-wide marketplace with search and staff picks.
- **We chose to:** give each product its own shareable page. There is no profile and no marketplace.
- **Reason:** the scope's loop starts with the creator sharing a link, so discovery is out of scope at MVP.

### Sales list instead of analytics

- **Reference does:** shows view counts, conversion rates, revenue charts and UTM tracking.
- **We chose to:** show a plain list of sales, a revenue total and a sales count per product.
- **Reason:** "the sale appears on the creator's dashboard" is the last step of the core loop. Charts are polish above MVP.

### Advanced product types and extras left out

- **Reference does:** sells bundles, upsells, licence keys, booked calls and commissions, and offers reviews, communities, collaborators, integrations (Discord, Zoom and others), a public API and an MCP connector.
- **We chose to:** have none of these.
- **Reason:** each is a separate feature layered on top of the basic purchase. None is needed to prove the create-sell-buy loop.

### No cover images

- **Reference does:** shows a cover image and thumbnail on every product page.
- **We chose to:** use text-only product pages: name, description, price and creator.
- **Reason:** images are a second upload path with little effect on whether the loop works. Listed as nice-to-have.

### No admin or fraud tooling

- **Reference does:** runs risk scoring, platform blocks, compliance checks and tax forms.
- **We chose to:** have none.
- **Reason:** with no real money there is nothing to defraud. This is out of scope well beyond MVP.

## Technical decisions

### Stack: python-react with the local data layer

- **We chose:** a React (Vite) frontend, a FastAPI (Python) backend, and local SQLite storage with login sessions issued by our own backend as signed tokens (JWT).
- **Reason:** the user picked the Python backend. The local data layer means the demo runs right after cloning, with no accounts, keys or `.env` file. Sprint Zero ships from a small catalog of stack profiles so the build stays predictable.

### Project type: web-app

- **We chose:** a full web app with a creator dashboard and public buyer pages.
- **Reason:** the core loop has two audiences, creator and buyer, and both need screens.

### Uploaded files saved next to the database

- **We chose:** to save uploaded product files in a local uploads folder beside the SQLite file, with a size limit of 25 MB per file.
- **Reason:** this keeps the zero-setup promise. The size limit stops a demo from filling the disk by accident.

### Download links are unguessable tokens

- **We chose:** to give each purchase a long random token, with the download URL built from it, as Gumroad does with its `UrlRedirect`.
- **Reason:** buyers have no account, so the token is their proof of purchase. It is safe enough for a demo and mirrors the reference.

### Prices stored in cents

- **We chose:** to store all amounts as whole cents and copy the price onto each purchase at the moment of sale.
- **Reason:** this avoids rounding errors. It also means changing a product's price never rewrites past sales, which is an acceptance criterion in the PRD.

### Testing: Playwright via MCP

- **We chose:** Playwright driven by the QA sub-agent through the Playwright MCP, plus HTTP integration tests against the API.
- **Reason:** browser-driven tests cover the real journey, including sign-up, login, logout and the buyer checkout. Through MCP the agent drives the browser without anyone wiring up a test framework by hand.

### Build level: MVP

- **We chose:** MVP.
- **Reason:** the goal is to show that the idea actually works: real accounts, real saved data, and a sale that really appears. A clickable mock would not prove delivery, and Prod-level polish is not needed for a demo.

## What we'd add next

1. **Pay-what-you-want pricing with a minimum.** This is Gumroad's signature pricing feature and adds one field plus one checkout input. It has the highest value per hour.
2. **Cover images on product pages.** Product pages without visuals look unfinished, and buyers judge digital products by their cover.
3. **A creator profile page** listing all published products, which turns single links into a small storefront.
4. **Receipt emails** (via a simple email provider). Without them, a buyer who loses the success page has to find their download link some other way.
5. **Real payments through Stripe Checkout.** This is the biggest jump in realism, but also the biggest jump in setup, since it needs an account and keys.

## Build-time decisions (backend)

- **Signup name messages:** the contract names no message for a missing or over-long signup name, so the backend returns `400 validation_error` with "Name is required" and "Name must be 120 characters or fewer". The product form reuses "Name must be 120 characters or fewer" for names over 120 characters.
- **Malformed request bodies:** a body that is not valid JSON is treated as empty, so it gets the normal field messages (for example "Invalid email or password" on login) rather than a generic error. Any remaining FastAPI 422 becomes `400 { "error": "validation_error", "message": "Invalid request" }`.
- **Missing price on create:** a missing `price_cents` on `POST /products` returns "Price must be 0 or more", the same message as a negative or non-numeric price.
- **Seed slugs are fixed** (`line-icons-pro-x7k2`, `freelance-contract-kit-m3p8`, `notion-client-portal-template-q9d4`) so demo links stay stable across reseeds. Products created through the API get random suffixes as the contract describes.
