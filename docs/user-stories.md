# User stories

_Level: MVP. Expanded from `docs/prd.md`._

Screen URLs used below are the frontend routes: `/signup`, `/login`, `/dashboard` (my products), `/products/new`, `/products/:id/edit`, `/sales`, `/p/:slug` (public product page) and `/purchase/:token` (buyer success and download page). Visible labels in quotes are the exact text QA will look for.

## Must-have

### Story 1 — Sign up

**Story:** As a new user, I want to sign up with email and password so that I can access the product.

**Acceptance criteria:**

- Given I am on `/signup`, when I fill in "Name", "Email" and "Password" (8+ characters) and click "Create account", then my account is saved, a session is created and I land on `/dashboard`, where my name is shown in the header.
- Given an account already exists for that email, when I click "Create account", then the error "Email is already registered" is shown and I stay on `/signup`.
- Given my password is shorter than 8 characters, when I click "Create account", then the error "Password must be at least 8 characters" is shown.
- Given I am on `/signup`, when I click "Log in", then I am taken to `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 2 — Log in

**Story:** As a returning user, I want to log in so that I can see my own data.

**Acceptance criteria:**

- Given I have an account, when I enter my email and password on `/login` and click "Log in", then I land on `/dashboard` and see only my own products.
- Given I enter a wrong password, when I click "Log in", then the error "Invalid email or password" is shown and I stay on `/login`.
- Given I am signed out, when I visit `/dashboard`, `/products/new` or `/sales`, then I am redirected to `/login`.

**Priority:** Must-have
**Effort:** Small

### Story 3 — Session persists across reload

**Story:** As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.

**Acceptance criteria:**

- Given I am signed in on `/dashboard`, when I reload the page, then I am still on `/dashboard`, still signed in, and my products are listed.
- Given I am signed in, when I open `/sales` in a new tab, then the page loads without asking me to log in.

**Priority:** Must-have
**Effort:** Small

### Story 4 — Log out

**Story:** As a signed-in user, I want to log out so that my session ends.

**Acceptance criteria:**

- Given I am signed in, when I click "Log out" in the header, then I am taken to `/login`.
- Given I have logged out, when I visit `/dashboard`, then I am redirected to `/login`.
- Given I have logged out, when a creator API (for example the products list) is called without a session, then it responds with 401 Unauthorized.

**Priority:** Must-have
**Effort:** Small

### Story 5 — Create a product

**Story:** As a creator, I want to create a product with a name, description, price and downloadable file so that I have something to sell.

**Acceptance criteria:**

- Given I am signed in on `/dashboard`, when I click "New product", then I am taken to `/products/new` with fields "Name", "Description", "Price (USD)" and "File".
- Given I fill in all fields with a valid price (for example `19` or `4.99`) and choose a file under 25 MB, when I click "Save product", then I return to `/dashboard` and the new product appears with the status "Draft".
- Given I leave "Name" empty or choose no file, when I click "Save product", then the error "Name and file are required" is shown and nothing is saved.
- Given I enter a negative or non-numeric price, when I click "Save product", then the error "Price must be 0 or more" is shown.
- Given I created a product, when the server restarts and I reload `/dashboard`, then the product is still listed.

**Priority:** Must-have
**Effort:** Medium

### Story 6 — List my products

**Story:** As a creator, I want to see a list of my products with their published status so that I know what is live.

**Acceptance criteria:**

- Given I have products, when I open `/dashboard`, then each product row shows its name, price formatted as `$19.00`, a status badge reading "Published" or "Draft", and its sales count.
- Given another creator has products, when I open `/dashboard`, then none of their products appear.
- Given I have no products, when I open `/dashboard`, then I see the text "No products yet" and a "New product" button.

**Priority:** Must-have
**Effort:** Small

### Story 7 — Publish and share

**Story:** As a creator, I want to publish a product and get a shareable public link so that buyers can find it.

**Acceptance criteria:**

- Given a product with the status "Draft", when I click "Publish" on its row, then the badge changes to "Published" and a "Copy link" button appears next to the public URL (for example `http://localhost:5173/p/line-icons-pro-x7k2`).
- Given the product is published, when I click "Copy link", then the public URL is copied to the clipboard and the button briefly reads "Copied".
- Given a product is a draft, when anyone opens its `/p/:slug` URL, then the page shows "This product is not available" and no "Buy" button.

**Priority:** Must-have
**Effort:** Small

### Story 8 — View a public product page

**Story:** As a buyer, I want to open a product link and see the name, description and price without signing in so that I can decide whether to buy.

**Acceptance criteria:**

- Given a product is published, when a signed-out visitor opens `/p/:slug`, then the page shows the product name as a heading, the description, the price (for example `$19.00`), "by [creator name]", and a button reading "Buy for $19.00".
- Given a published product's price is $0, when the page loads, then the button reads "Get it free".
- Given an unknown slug, when the page loads, then it shows "This product is not available".

**Priority:** Must-have
**Effort:** Small

### Story 9 — Check out with email

**Story:** As a buyer, I want to check out with just my email address so that I can buy quickly without creating an account.

**Acceptance criteria:**

- Given I am on a published product page, when I click "Buy for $19.00", then a checkout form appears with an "Email" field, the note "Test checkout: no card is charged" and a "Pay $19.00" button (or "Get it free" for $0).
- Given I enter a valid email, when I click "Pay $19.00", then a purchase is saved with my email, the product, the amount of 1900 cents and the current time, and I am taken to `/purchase/:token`.
- Given I enter an invalid email (for example `marcus@`), when I click "Pay", then the error "Enter a valid email" is shown and no purchase is saved.

**Priority:** Must-have
**Effort:** Medium

### Story 10 — Download the file

**Story:** As a buyer, I want to download the file immediately after purchase, and again later from my download link, so that I get what I paid for.

**Acceptance criteria:**

- Given I have just completed checkout, when `/purchase/:token` loads, then I see "Thanks for your purchase!", the product name, the amount paid, my email address and a "Download" button.
- Given I click "Download", then the browser downloads the original file under its original filename.
- Given I bookmark `/purchase/:token`, when I open it later (even after a server restart), then the "Download" button still works.
- Given a made-up token, when I open `/purchase/:token`, then the page shows "Purchase not found" and no "Download" button.

**Priority:** Must-have
**Effort:** Medium

### Story 11 — See my sales

**Story:** As a creator, I want to see my sales (buyer email, product, amount, date) and my total revenue so that I know what is selling.

**Acceptance criteria:**

- Given buyers have bought my products, when I open `/sales` (linked as "Sales" in the header), then I see a table with the columns "Date", "Product", "Buyer" and "Amount", newest first.
- Given the sales table, then a "Total revenue" figure above it equals the sum of the "Amount" column, and a "Sales" count equals the number of rows.
- Given a buyer has just completed a purchase, when I reload `/sales`, then that sale is the top row.
- Given I change a product's price after a sale, when I view `/sales`, then the earlier sale still shows the original amount.
- Given I have no sales, when I open `/sales`, then I see "No sales yet" and a total revenue of `$0.00`.

**Priority:** Must-have
**Effort:** Small

## Should-have

### Story 12 — Edit a product

**Story:** As a creator, I want to edit a product's name, description, price or file so that I can fix mistakes or change pricing.

**Acceptance criteria:**

- Given I own a product, when I click "Edit" on its row, then `/products/:id/edit` opens with the current values pre-filled. The "File" field shows the current filename and is optional.
- Given I change the price and click "Save product", then `/dashboard` shows the new price and the public page shows the new price.
- Given I upload a new file, when a buyer downloads after that, then they get the new file.

**Priority:** Should-have
**Effort:** Small

### Story 13 — Unpublish a product

**Story:** As a creator, I want to unpublish a product so that it can no longer be bought.

**Acceptance criteria:**

- Given a product is published, when I click "Unpublish", then the badge changes to "Draft" and its public page shows "This product is not available".
- Given a product was unpublished, when an earlier buyer opens their `/purchase/:token`, then their "Download" button still works.

**Priority:** Should-have
**Effort:** Small

### Story 14 — Per-product sales count and revenue

**Story:** As a creator, I want to see the sales count and revenue for each product so that I can compare them.

**Acceptance criteria:**

- Given my products have sales, when I open `/dashboard`, then each row shows "N sales" and its revenue (for example `$57.00`).

**Priority:** Should-have
**Effort:** Small

### Story 15 — Delete an unsold product

**Story:** As a creator, I want to delete a product with no sales so that my list stays tidy.

**Acceptance criteria:**

- Given a product with zero sales, when I click "Delete" and confirm, then it disappears from `/dashboard` and its public page shows "This product is not available".
- Given a product with one or more sales, then no "Delete" button is shown (unpublish instead).

**Priority:** Should-have
**Effort:** Small

## Nice-to-have

- As a buyer with an account, I want a library of everything I have bought.
- As a creator, I want a public profile page that lists all my published products.
- As a creator, I want to offer pay-what-you-want pricing with a minimum.
- As a creator, I want to add a cover image to my product page.

## Edge cases to discuss

- A buyer purchases the same product twice with the same email. The default is to record two separate purchases, each with its own download link.
- A creator buys their own product. The default is to allow it and count it as a sale.
- A file upload over the 25 MB limit should be rejected with "File must be 25 MB or smaller" instead of failing silently.
- Two products have the same name. Slugs get a short random suffix so public URLs never collide.
- A product is deleted while a buyer is on its page mid-checkout. Checkout should fail with "This product is not available".

## Questions for the team

1. Should a $0 product skip the checkout form and go straight to the download page? (The default is to keep the email step so the creator still sees who downloaded.)
2. Should the dashboard header show total revenue, or keep it on `/sales` only? (The default is `/sales` only.)
