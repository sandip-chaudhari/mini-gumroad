# Reference brief — Gumroad

**Company URL:** https://gumroad.com/
**Repo URL:** https://github.com/antiwork/gumroad
**Language(s):** Ruby (Rails backend), TypeScript (React frontend via Inertia), with small amounts of Go, Python and shell

---

## What it does

Gumroad is an e-commerce platform that lets independent creators sell digital products, such as ebooks, courses, templates, music, software licences and video, directly to their own audience. A creator uploads a file, sets a price, and gets a shareable product page with a built-in checkout. Gumroad handles payment processing, delivery, sales tax and payouts, and charges a flat fee per sale (10% plus $0.50 on direct sales, 30% on sales through its Discover marketplace) instead of a monthly subscription.

## Core user flow

1. A creator signs up and opens the products dashboard.
2. They create a product: a name, description, cover image and price (fixed or pay-what-you-want), and they upload the downloadable file(s) under the Content tab.
3. They publish the product, which gives it a public product page at a short permalink they can share anywhere.
4. A buyer opens the link, enters an email address and payment details, and completes checkout.
5. The buyer gets a receipt and immediate access to the file. If the buyer has an account, the purchase also appears in their Library.
6. The sale appears on the creator's sales and analytics dashboard, and the creator's balance increases ahead of the next payout.

## How it works (high level)

- A large Rails monolith (MySQL, Redis, Elasticsearch, Sidekiq background jobs) serves both the creator dashboard and the public storefront. React pages are rendered through Inertia.
- A product (legacy model name `Link`) owns its prices, variants and product files. A buyer's `Purchase` records the sale, and a `UrlRedirect` grants time-limited, secure access to download the files.
- Payments go through Stripe and PayPal (and historically Braintree). Gumroad acts as merchant of record, so it handles sales tax and VAT and pays sellers out to bank accounts in dozens of countries.
- Files are stored on S3, and video is transcoded for streaming. PDFs can be stamped with the buyer's details as an anti-piracy measure.

## Feature inventory

| Feature | What it does |
|---------|--------------|
| Creator signup and login | Email/password accounts, two-factor auth, social login |
| Product creation | Name, description (rich text), cover image, thumbnail, custom permalink |
| Pricing | Fixed price, pay-what-you-want with a minimum, currency choice |
| Product files | Upload downloadable content (PDF, ZIP, audio, video), organised into folders |
| Publish/unpublish | Toggle whether a product is live and purchasable |
| Public product page | Shareable landing page with description, price and buy button |
| Checkout | Card/PayPal payment, cart with several products, guest checkout by email |
| Download delivery | Secure download links after purchase, plus a receipt email |
| Buyer library | A logged-in buyer sees all their purchases in one place |
| Sales dashboard | List of sales and customers, with revenue totals |
| Analytics | Views, conversion and revenue over time, UTM link tracking |
| Payouts | Seller balance, scheduled and instant payouts to bank or PayPal |
| Sales tax and VAT | Gumroad collects and remits tax as merchant of record |
| Variants and versions | Tiers or options per product, each with its own price |
| Subscriptions and memberships | Recurring billing, member-only content, installment plans |
| Pre-orders | Sell before release, charge on launch |
| Bundles | Sell several products together |
| Discount and offer codes | Percentage or fixed discounts, limited-use codes |
| Upsells and cross-sells | Offer extra products during checkout |
| Affiliates | Direct and global affiliate programmes with commission tracking |
| Collaborators | Split revenue with co-creators |
| Creator profile and storefront | Customisable profile page with product sections, posts and wishlists |
| Custom domains | Serve a storefront on the creator's own domain |
| Audience and followers | Follower list, imported customers |
| Email posts and workflows | Broadcast emails and automated email sequences to customers or followers |
| Discover marketplace | Gumroad-wide search and browse, with staff picks and taxonomy |
| Reviews and ratings | Buyers review products, and creators can respond |
| License keys | Generate and verify software licence keys |
| Calls and commissions | Sell booked calls (with calendar integration) and commissioned work |
| Communities | Chat communities for customers |
| Refunds and disputes | Refund policies, refund requests, chargeback handling |
| Integrations | Discord, Circle, Zoom, Google Calendar, Dropbox, webhooks ("pings") |
| Public API and OAuth | REST API, OAuth apps, an MCP connector and a CLI |
| PDF stamping and video streaming | Anti-piracy watermarking and transcoded video playback |
| Admin and fraud tooling | Risk signals, platform blocks, compliance info, tax forms |

## Data model (if repo provided)

- **User**: a creator or a buyer (one model for both). Has a seller profile, payout info and compliance info.
- **Link (Product)**: belongs to a User (the seller). Has prices, variants, a permalink, a published flag, and product files.
- **ProductFile**: a downloadable file attached to a product, optionally in a ProductFolder.
- **Purchase**: one buyer buying one product. It records the buyer email, the price paid, the seller, the product and the state (successful, refunded, and so on). Belongs to a Charge or Order when several products are bought together.
- **UrlRedirect**: the access token that lets a purchaser view and download a product's content.
- **Balance / Payment**: the money a seller has accrued and the payouts made from it.
- **Subscription, OfferCode, Affiliate, Installment (email post), Workflow**: advanced features layered on Purchase and Link.

## Key files and folders (if repo provided)

| Path | What it does |
|------|--------------|
| `app/models/` | Around 400 ActiveRecord models, including `link.rb` (product), `purchase.rb`, `product_file.rb`, `url_redirect.rb`, `user.rb`, and about 100 per-country bank-account models |
| `app/controllers/` | Rails controllers for checkout, library, dashboard, products, purchases, discover, API and admin |
| `app/javascript/` | The React/TypeScript frontend: `pages`, `components`, `layouts`, `inertia`, plus an embeddable checkout `widget` |
| `app/business/`, `app/services/` | Domain logic for payments, payouts, tax and sales |
| `app/sidekiq/` | Background jobs (emails, payouts, transcoding, analytics) |
| `db/` | MySQL schema and migrations |
| `spec/` | An RSpec test suite, including integration tests |
| `docker/` | Local service setup (MySQL, Redis, Elasticsearch) |

## Who it's for

The person setting it up is an independent creator, such as a writer, designer, educator, musician or developer, who wants to sell a digital product without running a store. The end user is the creator's fan or customer, who buys through a link and downloads what they paid for.

## Things worth flagging

- The real product's complexity sits almost entirely in money movement: payment processors, merchant-of-record tax handling, multi-country payouts, refunds, disputes and fraud. A simplified build should mock checkout entirely, which the scope already does.
- One User model serves both creators and buyers, and guest checkout by email is a first-class path. Requiring buyers to sign up would add friction the real product does not have.
- Delivery is token-based (`UrlRedirect`): access is granted by a purchase-specific link, not only by login. This pattern maps cleanly to a "download link after checkout" in a simplified build.
- The product is still called `Link` in the code, a legacy name that can confuse anyone reading the repo.
- AI/LLM surface: the repo includes an MCP connector (`mcp_connectors_controller`, `mcp_event_subscription`), an `llms_controller` (probably an llms.txt endpoint for AI crawlers) and a `gumclaw_controller`, which points to agent-facing integrations. None of this is needed for the core loop.
