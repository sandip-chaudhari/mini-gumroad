// Browser E2E for Mini Gumroad: auth dance + create-sell-buy core loop.
// Needs: backend on localhost:8000, frontend on localhost:5173.
// Run:   PLAYWRIGHT_DIR=/path/to/dir/with/node_modules/playwright node server/tests/e2e.mjs
import { createRequire } from 'node:module'
const require = createRequire((process.env.PLAYWRIGHT_DIR || process.cwd()) + '/')
const { chromium } = require('playwright')

const APP = 'http://localhost:5173'
const API = 'http://localhost:8000'
const stamp = Date.now()
const creator = { name: 'Odette Lindqvist', email: `qa-test-${stamp}@example.com`, password: 'qapassword123' }
const productName = `QA Watercolor Pack ${stamp}`
const buyerEmail = `buyer-${stamp}@example.com`
const FILE_BODY = `watercolor textures ${stamp}`

let total = 0, failed = 0
const failures = []
async function step(name, fn) {
  total++
  try { await fn(); console.log(`PASS  ${name}`) }
  catch (e) { failed++; failures.push(name); console.log(`FAIL  ${name}  ${String(e.message).split('\n')[0]}`) }
}
const assert = (c, msg) => { if (!c) throw new Error(msg) }
const tid = (page, id) => page.locator(`[data-testid="${id}"]`)

const browser = await chromium.launch()
const ctx = await browser.newContext({ acceptDownloads: true })
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP })
const page = await ctx.newPage()
const consoleErrors = []
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()) })
page.on('dialog', (d) => d.accept())

// ---------------- auth dance ----------------
await step('A1 signed-out visit to / redirects to /login', async () => {
  await page.goto(APP + '/')
  await page.waitForURL('**/login')
  await tid(page, 'login-button').waitFor()
})

await step('A2 /login "Create account" link -> /signup', async () => {
  await tid(page, 'go-to-signup').click()
  await page.waitForURL('**/signup')
})

await step('A3 sign up fresh user -> /dashboard with name in header', async () => {
  await tid(page, 'name-input').fill(creator.name)
  await tid(page, 'email-input').fill(creator.email)
  await tid(page, 'password-input').fill(creator.password)
  await tid(page, 'signup-button').click()
  await page.waitForURL('**/dashboard')
  await tid(page, 'user-name').waitFor()
  assert((await tid(page, 'user-name').innerText()) === creator.name, 'header name mismatch')
  await page.getByText('No products yet').waitFor()
})

await step('A4 token stored in localStorage as access_token', async () => {
  const t = await page.evaluate(() => localStorage.getItem('access_token'))
  assert(t && t.split('.').length === 3, `token=${t}`)
})

await step('A5 session persists on reload', async () => {
  await page.reload()
  await tid(page, 'user-name').waitFor()
  assert(page.url().endsWith('/dashboard'), `url ${page.url()}`)
  assert((await tid(page, 'user-name').innerText()) === creator.name, 'name lost after reload')
})

await step('A6 /sales opens in a new tab without re-login', async () => {
  const tab = await ctx.newPage()
  await tab.goto(APP + '/sales')
  await tab.getByText('No sales yet').waitFor()
  assert(tab.url().endsWith('/sales'), `url ${tab.url()}`)
  assert((await tid(tab, 'total-revenue').innerText()) === '$0.00', 'empty revenue not $0.00')
  await tab.close()
})

await step('A7 log out -> /login, token cleared', async () => {
  await tid(page, 'logout-button').click()
  await page.waitForURL('**/login')
  assert((await page.evaluate(() => localStorage.getItem('access_token'))) === null, 'token not cleared')
})

for (const path of ['/dashboard', '/products/new', '/sales']) {
  await step(`A8 signed-out visit to ${path} redirects to /login`, async () => {
    await page.goto(APP + path)
    await page.waitForURL('**/login')
  })
}

await step('A9 API returns 401 without a token (from browser origin)', async () => {
  const r = await page.evaluate(async (api) => {
    const res = await fetch(api + '/products')
    return { status: res.status, body: await res.json() }
  }, API)
  assert(r.status === 401 && r.body.error === 'unauthorized' && r.body.message === 'Please log in.', JSON.stringify(r))
})

await step('A10 wrong password shows "Invalid email or password"', async () => {
  await tid(page, 'email-input').fill(creator.email)
  await tid(page, 'password-input').fill('wrong-password')
  await tid(page, 'login-button').click()
  await page.getByText('Invalid email or password').waitFor()
  assert(page.url().endsWith('/login'), 'left /login')
})

await step('A11 log in again -> /dashboard', async () => {
  await tid(page, 'password-input').fill(creator.password)
  await tid(page, 'login-button').click()
  await page.waitForURL('**/dashboard')
  await tid(page, 'user-name').waitFor()
})

await step('A12 corrupted token -> redirected to /login on reload', async () => {
  await page.evaluate(() => localStorage.setItem('access_token', 'expired'))
  await page.reload()
  await page.waitForURL('**/login')
})

await step('A13 duplicate signup shows "Email is already registered"', async () => {
  await page.goto(APP + '/signup')
  await tid(page, 'name-input').fill('Someone Else')
  await tid(page, 'email-input').fill(creator.email)
  await tid(page, 'password-input').fill('anotherpass1')
  await tid(page, 'signup-button').click()
  await page.getByText('Email is already registered').waitFor()
  assert(page.url().endsWith('/signup'), 'left /signup')
})

// ---------------- core loop ----------------
await step('C1 log in as creator', async () => {
  await page.goto(APP + '/login')
  await tid(page, 'email-input').fill(creator.email)
  await tid(page, 'password-input').fill(creator.password)
  await tid(page, 'login-button').click()
  await page.waitForURL('**/dashboard')
})

await step('C2 "New product" -> /products/new with Name/Description/Price (USD)/File', async () => {
  await tid(page, 'new-product-button').click()
  await page.waitForURL('**/products/new')
  for (const label of ['Name', 'Description', 'Price (USD)', 'File']) await page.getByLabel(label, { exact: true }).waitFor()
})

await step('C3 empty form shows "Name and file are required"', async () => {
  await page.locator('#price').fill('5')
  await tid(page, 'save-product').click()
  await page.getByText('Name and file are required').waitFor()
})

await step('C4 create product with a small file -> Draft row on /dashboard', async () => {
  await page.locator('#name').fill(productName)
  await page.locator('#description').fill('Twelve scanned watercolor textures at 600 dpi.')
  await page.locator('#price').fill('7.50')
  await page.locator('#file').setInputFiles({ name: 'watercolor.txt', mimeType: 'text/plain', buffer: Buffer.from(FILE_BODY) })
  await tid(page, 'save-product').click()
  await page.waitForURL('**/dashboard')
  const row = tid(page, 'product-row').filter({ hasText: productName })
  await row.waitFor()
  const text = await row.innerText()
  assert(text.includes('Draft') && text.includes('$7.50') && text.includes('0 sales'), text)
})

let publicUrl = ''
await step('C5 draft public page shows "This product is not available"', async () => {
  const prod = await page.evaluate(async (api) => {
    const r = await fetch(api + '/products', { headers: { Authorization: 'Bearer ' + localStorage.getItem('access_token') } })
    return (await r.json()).products[0]
  }, API)
  const anon = await browser.newPage()
  await anon.goto(`${APP}/p/${prod.slug}`)
  await anon.getByText('This product is not available').waitFor()
  assert((await tid(anon, 'buy-button').count()) === 0, 'buy button shown on draft')
  await anon.close()
})

await step('C6 Publish -> badge Published + public URL + Copy link', async () => {
  const row = tid(page, 'product-row').filter({ hasText: productName })
  await row.getByRole('button', { name: 'Publish', exact: true }).click()
  await row.getByText('Published', { exact: true }).waitFor()
  publicUrl = await row.locator('[data-testid="public-url"]').getAttribute('href')
  assert(/^http:\/\/localhost:5173\/p\/qa-watercolor-pack-\d+-[a-z0-9]{4}$/.test(publicUrl), publicUrl)
  await row.locator('[data-testid="copy-link"]').waitFor()
})

await step('C7 Copy link -> "Copied" and clipboard has URL', async () => {
  const row = tid(page, 'product-row').filter({ hasText: productName })
  await row.locator('[data-testid="copy-link"]').click()
  await row.getByRole('button', { name: 'Copied' }).waitFor({ timeout: 1400 })
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '(clipboard read blocked)')
  assert(clip === publicUrl, `clipboard=${clip}`)
})

let purchaseUrl = ''
const buyerCtx = await browser.newContext({ acceptDownloads: true })
const buyer = await buyerCtx.newPage()
await step('C8 signed-out buyer sees public page (name, by creator, $7.50, "Buy for $7.50")', async () => {
  await buyer.goto(publicUrl)
  await buyer.getByRole('heading', { name: productName }).waitFor()
  await buyer.getByText(`by ${creator.name}`).waitFor()
  assert((await tid(buyer, 'product-price').innerText()) === '$7.50', 'price text')
  assert((await tid(buyer, 'buy-button').innerText()) === 'Buy for $7.50', await tid(buyer, 'buy-button').innerText())
  assert((await buyer.evaluate(() => localStorage.getItem('access_token'))) === null, 'buyer not signed out')
})

await step('C9 "Buy" opens checkout: Email field, test note, "Pay $7.50"', async () => {
  await tid(buyer, 'buy-button').click()
  await buyer.getByLabel('Email').waitFor()
  await buyer.getByText('Test checkout: no card is charged').waitFor()
  assert((await tid(buyer, 'pay-button').innerText()) === 'Pay $7.50', 'pay label')
})

await step('C10 invalid email shows "Enter a valid email"', async () => {
  await buyer.locator('#email').fill('marcus@')
  await tid(buyer, 'pay-button').click()
  await buyer.getByText('Enter a valid email').waitFor()
})

await step('C11 valid email + Pay -> /purchase/:token receipt', async () => {
  await buyer.locator('#email').fill(buyerEmail)
  await tid(buyer, 'pay-button').click()
  await buyer.waitForURL(/\/purchase\/[A-Za-z0-9_-]{32,}$/)
  purchaseUrl = buyer.url()
  await buyer.getByText('Thanks for your purchase!').waitFor()
  await buyer.getByText(productName).waitFor()
  assert((await tid(buyer, 'purchase-amount').innerText()) === '$7.50', 'amount')
  assert((await tid(buyer, 'purchase-email').innerText()) === buyerEmail, 'email')
})

await step('C12 Download link: real browser download with original filename and bytes', async () => {
  const link = tid(buyer, 'download-link')
  assert((await link.innerText()).trim() === 'Download', 'label')
  const [dl] = await Promise.all([buyer.waitForEvent('download'), link.click()])
  assert(dl.suggestedFilename() === 'watercolor.txt', dl.suggestedFilename())
  const fs = await import('node:fs/promises')
  const body = await fs.readFile(await dl.path(), 'utf8')
  assert(body === FILE_BODY, `bytes=${body}`)
})

await step('C13 Download href fetch: 200, attachment header', async () => {
  const href = await tid(buyer, 'download-link').getAttribute('href')
  assert(href.startsWith(API + '/public/purchases/') && href.endsWith('/download'), href)
  const res = await fetch(href)
  const cd = res.headers.get('content-disposition')
  assert(res.status === 200 && cd === 'attachment; filename="watercolor.txt"' && (await res.text()) === FILE_BODY, `${res.status} ${cd}`)
})

await step('C14 bookmarked /purchase/:token reloads fine; made-up token -> "Purchase not found"', async () => {
  await buyer.goto(purchaseUrl)
  await tid(buyer, 'download-link').waitFor()
  await buyer.goto(APP + '/purchase/made-up-token-123')
  await buyer.getByText('Purchase not found').waitFor()
  assert((await tid(buyer, 'download-link').count()) === 0, 'download shown for bad token')
})
await buyerCtx.close()

await step('C15 creator logs back in; sale is top row on /sales with correct total', async () => {
  await page.goto(APP + '/login')
  await page.evaluate(() => localStorage.clear())
  await page.goto(APP + '/login')
  await tid(page, 'email-input').fill(creator.email)
  await tid(page, 'password-input').fill(creator.password)
  await tid(page, 'login-button').click()
  await page.waitForURL('**/dashboard')
  await tid(page, 'nav-sales').click()
  await page.waitForURL('**/sales')
  const top = tid(page, 'sale-row').first()
  await top.waitFor()
  const text = await top.innerText()
  assert(text.includes(productName) && text.includes(buyerEmail) && text.includes('$7.50'), text)
  assert((await tid(page, 'total-revenue').innerText()) === '$7.50', await tid(page, 'total-revenue').innerText())
  assert((await tid(page, 'sales-count').innerText()) === '1', await tid(page, 'sales-count').innerText())
  for (const h of ['Date', 'Product', 'Buyer', 'Amount']) await page.getByRole('columnheader', { name: h }).waitFor()
})

await step('C16 dashboard row shows "1 sales" + $7.50 revenue and no Delete', async () => {
  await page.goto(APP + '/dashboard')
  const row = tid(page, 'product-row').filter({ hasText: productName })
  await row.waitFor()
  const text = await row.innerText()
  assert(text.includes('1 sales') && text.includes('$7.50 revenue'), text)
  assert((await row.getByRole('button', { name: 'Delete' }).count()) === 0, 'Delete shown for sold product')
})

await step('C17 demo creator sees seeded data only (3 products, 4 sales)', async () => {
  await tid(page, 'logout-button').click()
  await page.waitForURL('**/login')
  await tid(page, 'email-input').fill('demo@minigumroad.dev')
  await tid(page, 'password-input').fill('demo1234')
  await tid(page, 'login-button').click()
  await page.waitForURL('**/dashboard')
  await tid(page, 'product-row').first().waitFor()
  assert((await tid(page, 'product-row').count()) === 3, 'demo product count')
  assert((await page.getByText(productName).count()) === 0, "other creator's product visible")
  await tid(page, 'nav-sales').click()
  await tid(page, 'sale-row').first().waitFor()
  assert((await tid(page, 'sale-row').count()) === 4, 'demo sales count')
})

await step('C18 no unexpected console errors', async () => {
  // 401s from the deliberate bad-token / signed-out checks are expected network errors.
  const unexpected = consoleErrors.filter((t) => !/401|409|400|Unauthorized|Failed to load resource/i.test(t))
  assert(unexpected.length === 0, unexpected.join(' | '))
})

await browser.close()
console.log(`\n${total - failed}/${total} passed${failures.length ? '\nFailed: ' + failures.join('; ') : ''}`)
process.exit(failed ? 1 : 0)
