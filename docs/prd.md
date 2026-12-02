# Mini Gumroad — PRD

_Built with Sprint Zero. Reference: Gumroad. Level: MVP._

## 1. Problem statement

Independent creators such as writers, designers, educators and developers often have a single digital file worth selling: an ebook, a template pack or a preset bundle. Setting up a full online store for one file is overkill. They need to upload the file, name a price, and get a link they can post anywhere, and buyers need to be able to pay and download without creating an account.

Mini Gumroad proves that loop works end-to-end with real accounts and real stored data. It is a working demo of the idea, not a payments business, so checkout is simulated.

## 2. Goals

- Enable a new creator to sign up and publish their first product with a downloadable file in under 3 minutes.
- Enable a buyer to go from a product link to a downloaded file in under 1 minute, with no account required.
- Show every completed sale on the creator's sales dashboard immediately, with the correct buyer email, amount and running revenue total.
- Keep 100% of product pages and downloads working after a server restart. All data persists.

## 3. Non-goals

These come straight from the scope:

- Real payments. There is no Stripe or PayPal and no card details are collected. Checkout is a simulated "pay" step that always succeeds.
- Email and newsletters. There are no receipt emails, broadcasts or automated sequences. The buyer gets their download link on screen.
- Affiliates and discount codes.
- Subscriptions, memberships and installment plans. Every purchase is a one-time purchase.

Also out of scope at MVP level, although the reference has them: payouts and balances, sales tax and VAT, refunds and disputes, product variants and tiers, bundles, upsells, pre-orders, the Discover marketplace, reviews, licence keys, custom domains, customisable creator storefronts, analytics charts, collaborators, communities, integrations, a public API, PDF stamping and video streaming.

## 4. Users & use cases

**Priya, a freelance designer**, has a pack of 40 Figma icon templates. She signs up for Mini Gumroad, creates a product called "Line Icons Pro", writes a short description, sets the price at $19 and uploads her ZIP file. She publishes it, copies the product link and pastes it into her newsletter and onto social media.

**Marcus, one of Priya's followers**, clicks the link on his phone. He sees the product name, description and price, clicks "Buy", types his email address and confirms the simulated payment. He is taken straight to a success page with a download button and gets the ZIP. If he loses the page, the download link he was given still works later.

**Priya checks in that evening.** Her sales dashboard shows Marcus's purchase, with his email address, the product, $19 and the time of the sale, and her total revenue has gone up by $19. She decides to raise the price to $24 for new buyers. Marcus's purchase still shows the $19 he paid.

## 5. User stories

### Must-have

- **US-1.** As a new user, I want to sign up with email and password so that I can access the product.
- **US-2.** As a returning user, I want to log in so that I can see my own data.
- **US-3.** As a signed-in user, I want my session to persist across reloads so that I don't have to log in every time.
- **US-4.** As a signed-in user, I want to log out so that my session ends.
- **US-5.** As a creator, I want to create a product with a name, description, price and downloadable file so that I have something to sell.
- **US-6.** As a creator, I want to see a list of my products with their published status so that I know what is live.
- **US-7.** As a creator, I want to publish a product and get a shareable public link so that buyers can find it.
- **US-8.** As a buyer, I want to open a product link and see the name, description and price without signing in so that I can decide whether to buy.
- **US-9.** As a buyer, I want to check out with just my email address so that I can buy quickly without creating an account.
- **US-10.** As a buyer, I want to download the file immediately after purchase, and again later from my download link, so that I get what I paid for.
- **US-11.** As a creator, I want to see my sales (buyer email, product, amount, date) and my total revenue so that I know what is selling.

### Should-have

- **US-12.** As a creator, I want to edit a product's name, description, price or file so that I can fix mistakes or change pricing.
- **US-13.** As a creator, I want to unpublish a product so that it can no longer be bought.
- **US-14.** As a creator, I want to see the sales count and revenue for each product so that I can compare them.
- **US-15.** As a creator, I want to delete a product with no sales so that my list stays tidy.

### Nice-to-have

- **US-16.** As a buyer with an account, I want a library of everything I have bought.
- **US-17.** As a creator, I want a public profile page that lists all my published products.
- **US-18.** As a creator, I want to offer pay-what-you-want pricing with a minimum.
- **US-19.** As a creator, I want to add a cover image to my product page.

## 6. Acceptance criteria

**US-1: Sign up**
- Given I am on the sign-up page, when I enter a name, a new email address and a password of at least 8 characters and submit, then my account is saved, I am signed in and I land on my products dashboard.
- Given an account already exists for that email, when I try to sign up with it, then I see a message saying the email is already registered and no second account is created.

**US-2: Log in**
- Given I have an account, when I enter the correct email and password, then I am signed in and see my products dashboard with only my own products.
- Given I enter a wrong password, when I submit, then I see "Invalid email or password" and stay signed out.

**US-3: Session persistence**
- Given I am signed in, when I reload the page or close and reopen the tab, then I am still signed in and my dashboard loads.

**US-4: Log out**
- Given I am signed in, when I click "Log out", then I return to the login page, and visiting the dashboard URL directly sends me back to login.
- Given I am signed out, when a creator-only page or creator API is requested, then access is refused.

**US-5: Create a product**
- Given I am signed in, when I fill in a name, a description, a price in dollars (0 or more) and a file, and save, then the product is stored, linked to my account and listed on my dashboard as a draft (unpublished).
- Given I restart the server, when I reload the dashboard, then the product and its file are still there.

**US-6: List my products**
- Given I have products, when I open the dashboard, then I see each product's name, price, published or draft status and sales count, and I never see another creator's products.
- Given I have no products, when I open the dashboard, then I see a prompt to create my first product.

**US-7: Publish and share**
- Given I own a draft product, when I click "Publish", then it is marked as published and I see its public link (for example `/p/line-icons-pro-x7k2`), which I can copy.
- Given a product is still a draft, when anyone opens its public link, then they see a "not available" page.

**US-8: View a product page**
- Given a product is published, when a signed-out visitor opens its link, then they see the name, description, price, the creator's name and a "Buy" button. The file itself is not exposed.

**US-9: Check out**
- Given I am on a published product page, when I click "Buy", enter a valid email address and confirm the simulated payment, then a purchase is saved with my email, the product, the price at the moment of purchase and a timestamp, and I am taken to a success page.
- Given I enter an invalid email, when I confirm, then I see an error and no purchase is saved.

**US-10: Download**
- Given I have just completed a purchase, when the success page loads, then I see a "Download" button, and clicking it downloads the creator's original file.
- Given I revisit my unique download link later, when I open it, then I can download the file again.
- Given someone uses a made-up download link, when they open it, then they see "not found" and get no file.

**US-11: Sales dashboard**
- Given buyers have purchased my products, when I open the sales page, then I see one row per sale (buyer email, product name, amount paid, date), newest first, and a total revenue figure that equals the sum of the rows.
- Given I change a product's price after a sale, when I view sales, then the earlier sale still shows the amount actually paid.
- Given another creator has sales, when I view my sales page, then none of their sales appear.

## 7. Risks & assumptions

**Risks**

- File storage on local disk works for a demo but is not shared between machines, and large files (over about 50 MB) will be slow. The build should set an upload limit.
- Without real payments, the "sales" numbers are only as real as the demo. That is fine for proving the loop, but no one should mistake it for a working store.
- Download links are bearer links: anyone who has one can download the file. This matches the reference's behaviour and is acceptable at this level.
- The data lives in a local SQLite file. Deleting it wipes everything, and re-running the seed restores the demo data.

**Assumptions**

- [ASSUMPTION] Buyers do not need accounts. Checkout needs only an email address, as with the reference's guest checkout.
- [ASSUMPTION] One file per product is enough for MVP. The reference supports several files and folders.
- [ASSUMPTION] Prices are in USD only and are stored as whole cents. $0 (free) products are allowed and go through the same checkout.
- [ASSUMPTION] Every account is a creator account. There is no separate buyer role.

## 8. Open questions

- Should free ($0) products skip the "confirm payment" step entirely? (The default is to keep the same flow for simplicity.)
- Should a creator be able to buy their own product? (The default is to allow it; it is harmless in a demo.)

## 9. Success metrics

- **Leading:** the time from sign-up to first published product, with a target under 3 minutes in a demo walkthrough.
- **Leading:** the percentage of product-page visits that reach the success page during demo sessions.
- **Lagging:** the number of creators who publish a second product after their first sale, a sign the loop is worth coming back to.
- **Lagging:** end-to-end QA of create, publish, buy, download and see the sale passes on a fresh clone with no manual setup.
