// HTTP integration tests for every endpoint in docs/api-contract.md.
// Run: node server/tests/integration.test.mjs  (backend must be on localhost:8000, seeded)
const API = 'http://localhost:8000'
const results = []
let failed = 0

function check(name, cond, detail = '') {
  results.push(name)
  if (cond) console.log(`PASS  ${name}`)
  else { failed++; console.log(`FAIL  ${name}  ${detail}`) }
}

async function call(path, { method = 'GET', token, json, form, headers = {} } = {}) {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  let body
  if (json !== undefined) { h['Content-Type'] = 'application/json'; body = JSON.stringify(json) }
  if (form) body = form
  const res = await fetch(API + path, { method, headers: h, body })
  const text = await res.text()
  let data = null
  try { data = JSON.parse(text) } catch { data = text }
  return { status: res.status, data, headers: res.headers, text }
}

const isErr = (r, status, error, message) =>
  r.status === status && r.data && r.data.error === error && r.data.message === message
const show = (r) => `got ${r.status} ${typeof r.data === 'string' ? r.data.slice(0, 120) : JSON.stringify(r.data)}`
const Z = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const FORBIDDEN = ['user_id', 'password_hash', 'file_path']

function deepKeys(obj, out = []) {
  if (Array.isArray(obj)) obj.forEach((o) => deepKeys(o, out))
  else if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) { out.push(k); deepKeys(obj[k], out) }
  return out
}
const noForbidden = (data) => !deepKeys(data).some((k) => FORBIDDEN.includes(k))

const PRODUCT_KEYS = ['id', 'name', 'description', 'price_cents', 'slug', 'published', 'file_name',
  'file_size_bytes', 'sales_count', 'revenue_cents', 'created_at', 'updated_at'].sort()
const productShape = (p) =>
  p && JSON.stringify(Object.keys(p).sort()) === JSON.stringify(PRODUCT_KEYS) &&
  UUID.test(p.id) && typeof p.published === 'boolean' && Number.isInteger(p.price_cents) &&
  Z.test(p.created_at) && Z.test(p.updated_at)

function productForm({ name, description, price_cents, fileName = 'notes.txt', content = 'hello buyer', file = true }) {
  const fd = new FormData()
  if (name !== undefined) fd.append('name', name)
  if (description !== undefined) fd.append('description', description)
  if (price_cents !== undefined) fd.append('price_cents', String(price_cents))
  if (file) fd.append('file', new Blob([content], { type: 'text/plain' }), fileName)
  return fd
}

const stamp = Date.now()

// ---- health
let r = await call('/')
check('GET / health', r.status === 200 && r.data.status === 'ok' && r.data.app === 'mini-gumroad', show(r))

// ---- CORS
{
  const res = await fetch(API + '/products', {
    method: 'OPTIONS',
    headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' },
  })
  check('CORS preflight allows localhost:5173 + Authorization',
    res.status === 200 && res.headers.get('access-control-allow-origin') === 'http://localhost:5173' &&
    /authorization/i.test(res.headers.get('access-control-allow-headers') || ''), `status ${res.status}`)
}

// ---- signup
const emailA = `qa-a-${stamp}@example.com`
r = await call('/auth/signup', { method: 'POST', json: { name: 'Dana Whitfield', email: `  ${emailA.toUpperCase()} `, password: 'goodpassword' } })
check('POST /auth/signup 201 + shape', r.status === 201 && typeof r.data.access_token === 'string' &&
  r.data.user && UUID.test(r.data.user.id) && r.data.user.name === 'Dana Whitfield' &&
  JSON.stringify(Object.keys(r.data.user).sort()) === '["created_at","email","id","name"]', show(r))
check('signup lowercases + trims email', r.data.user?.email === emailA, show(r))
check('signup user.created_at has Z', Z.test(r.data.user?.created_at || ''), show(r))
check('signup omits password_hash', noForbidden(r.data), show(r))
const tokenA = r.data.access_token

r = await call('/auth/signup', { method: 'POST', json: { name: 'Dup', email: emailA, password: 'goodpassword' } })
check('signup duplicate -> 409 email_taken', isErr(r, 409, 'email_taken', 'Email is already registered'), show(r))
r = await call('/auth/signup', { method: 'POST', json: { name: 'Short', email: `s-${stamp}@example.com`, password: 'short' } })
check('signup short password -> 400 exact msg', isErr(r, 400, 'validation_error', 'Password must be at least 8 characters'), show(r))
r = await call('/auth/signup', { method: 'POST', json: { name: 'Bad', email: 'marcus@', password: 'goodpassword' } })
check('signup bad email -> 400 Enter a valid email', isErr(r, 400, 'validation_error', 'Enter a valid email'), show(r))
r = await call('/auth/signup', { method: 'POST', json: { name: '', email: `n-${stamp}@example.com`, password: 'goodpassword' } })
check('signup missing name -> 400 validation_error', r.status === 400 && r.data.error === 'validation_error', show(r))
console.log(`      (missing-name message is: "${r.data?.message}")`)

// ---- login
r = await call('/auth/login', { method: 'POST', json: { email: 'demo@minigumroad.dev', password: 'demo1234' } })
check('POST /auth/login 200 + shape', r.status === 200 && typeof r.data.access_token === 'string' && r.data.user?.email === 'demo@minigumroad.dev' && noForbidden(r.data), show(r))
const demo = r.data.access_token
r = await call('/auth/login', { method: 'POST', json: { email: 'demo@minigumroad.dev', password: 'wrongwrong' } })
check('login wrong password -> 401 invalid_credentials', isErr(r, 401, 'invalid_credentials', 'Invalid email or password'), show(r))
r = await call('/auth/login', { method: 'POST', json: { email: 'nobody@example.com', password: 'wrongwrong' } })
check('login unknown email -> 401 invalid_credentials', isErr(r, 401, 'invalid_credentials', 'Invalid email or password'), show(r))

// ---- me + 401s
r = await call('/auth/me', { token: demo })
check('GET /auth/me 200 { user }', r.status === 200 && r.data.user?.name === 'Sandip Test' && Z.test(r.data.user.created_at) && noForbidden(r.data), show(r))
for (const [m, p] of [['GET', '/auth/me'], ['GET', '/products'], ['POST', '/products'], ['GET', '/products/x'],
  ['PUT', '/products/x'], ['POST', '/products/x/publish'], ['POST', '/products/x/unpublish'], ['DELETE', '/products/x'], ['GET', '/sales']]) {
  r = await call(p, { method: m })
  check(`${m} ${p} no token -> 401`, isErr(r, 401, 'unauthorized', 'Please log in.'), show(r))
}
r = await call('/products', { token: 'expired' })
check('GET /products invalid token -> 401', isErr(r, 401, 'unauthorized', 'Please log in.'), show(r))

// ---- products list (demo)
r = await call('/products', { token: demo })
check('GET /products 200, 3 seeded products, shape', r.status === 200 && r.data.products?.length === 3 && r.data.products.every(productShape), show(r))
check('GET /products omits user_id/file_path', noForbidden(r.data), show(r))
const icons = r.data.products?.find((p) => p.slug === 'line-icons-pro-x7k2')
const kit = r.data.products?.find((p) => p.slug === 'freelance-contract-kit-m3p8')
const draft = r.data.products?.find((p) => p.slug === 'notion-client-portal-template-q9d4')
check('seed: Line Icons Pro $19 published', icons?.price_cents === 1900 && icons.published === true, JSON.stringify(icons))
check('seed: Freelance Contract Kit $12 published', kit?.price_cents === 1200 && kit.published === true, JSON.stringify(kit))
check('seed: Notion template $0 draft', draft?.price_cents === 0 && draft.published === false, JSON.stringify(draft))
const sorted = [...(r.data.products || [])].every((p, i, a) => i === 0 || a[i - 1].created_at >= p.created_at)
check('GET /products newest first', sorted, '')

// user A empty list
r = await call('/products', { token: tokenA })
check('new user GET /products -> { products: [] }', r.status === 200 && JSON.stringify(r.data) === '{"products":[]}', show(r))
r = await call('/sales', { token: tokenA })
check('new user GET /sales -> empty totals', r.status === 200 && JSON.stringify(r.data) === '{"total_revenue_cents":0,"sales_count":0,"sales":[]}', show(r))

// ---- ownership: another user's product -> 404
r = await call(`/products/${icons.id}`, { token: tokenA })
check("GET another user's product -> 404 Product not found", isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call(`/products/${icons.id}`, { method: 'PUT', token: tokenA, form: productForm({ name: 'hijack', file: false }) })
check("PUT another user's product -> 404", isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call(`/products/${icons.id}/publish`, { method: 'POST', token: tokenA })
check("publish another user's product -> 404", isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call(`/products/${icons.id}/unpublish`, { method: 'POST', token: tokenA })
check("unpublish another user's product -> 404", isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call(`/products/${icons.id}`, { method: 'DELETE', token: tokenA })
check("DELETE another user's product -> 404", isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call('/products/00000000-0000-4000-8000-000000000000', { token: demo })
check('GET unknown product id -> 404', isErr(r, 404, 'not_found', 'Product not found'), show(r))

// ---- GET /products/{id}
r = await call(`/products/${icons.id}`, { token: demo })
check('GET /products/{id} 200 shape', r.status === 200 && productShape(r.data) && noForbidden(r.data), show(r))

// ---- 409 delete with sales
r = await call(`/products/${icons.id}`, { method: 'DELETE', token: demo })
check('DELETE product with sales -> 409 has_sales', isErr(r, 409, 'has_sales', "Products with sales can't be deleted. Unpublish it instead."), show(r))

// ---- create (user A)
r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: 'Brush Pack Deluxe', description: 'Thirty procreate brushes.', price_cents: 499, fileName: 'brushes.txt', content: 'BRUSHES-V1' }) })
check('POST /products 201 draft shape', r.status === 201 && productShape(r.data) && r.data.published === false &&
  r.data.sales_count === 0 && r.data.revenue_cents === 0 && r.data.price_cents === 499 &&
  r.data.file_name === 'brushes.txt' && r.data.file_size_bytes === 10, show(r))
check('POST /products omits user_id/file_path', noForbidden(r.data), show(r))
check('slug = slugified name + -xxxx', /^brush-pack-deluxe-[a-z0-9]{4}$/.test(r.data.slug || ''), r.data.slug)
const p = r.data

r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: '', price_cents: 100 }) })
check('POST /products empty name -> 400 Name and file are required', isErr(r, 400, 'validation_error', 'Name and file are required'), show(r))
r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: 'No file', price_cents: 100, file: false }) })
check('POST /products no file -> 400 Name and file are required', isErr(r, 400, 'validation_error', 'Name and file are required'), show(r))
r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: 'Neg', price_cents: -5 }) })
check('POST /products negative price -> 400 Price must be 0 or more', isErr(r, 400, 'validation_error', 'Price must be 0 or more'), show(r))
r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: 'NaN', price_cents: 'abc' }) })
check('POST /products non-numeric price -> 400 Price must be 0 or more', isErr(r, 400, 'validation_error', 'Price must be 0 or more'), show(r))
{
  const big = new Uint8Array(25 * 1024 * 1024 + 1)
  const fd = new FormData()
  fd.append('name', 'Huge'); fd.append('price_cents', '100')
  fd.append('file', new Blob([big]), 'huge.bin')
  r = await call('/products', { method: 'POST', token: tokenA, form: fd })
  check('POST /products 25MB+1 file -> 413 file_too_large', isErr(r, 413, 'file_too_large', 'File must be 25 MB or smaller'), show(r))
}
r = await call('/products', { token: tokenA })
check('rejected creates saved nothing', r.data.products?.length === 1, show(r))

// ---- draft not public
r = await call(`/public/products/${p.slug}`)
check('GET /public/products/{draft} -> 404 not available', isErr(r, 404, 'not_found', 'This product is not available'), show(r))
r = await call(`/public/products/${p.slug}/purchase`, { method: 'POST', json: { email: 'x@example.com' } })
check('purchase draft -> 404 not available', isErr(r, 404, 'not_found', 'This product is not available'), show(r))

// ---- publish (idempotent)
r = await call(`/products/${p.id}/publish`, { method: 'POST', token: tokenA })
check('POST publish 200 published:true', r.status === 200 && r.data.published === true && productShape(r.data), show(r))
r = await call(`/products/${p.id}/publish`, { method: 'POST', token: tokenA })
check('publish idempotent', r.status === 200 && r.data.published === true, show(r))

// ---- public product
r = await call(`/public/products/${p.slug}`)
check('GET /public/products/{slug} exact shape', r.status === 200 &&
  JSON.stringify(Object.keys(r.data).sort()) === '["creator_name","description","name","price_cents","slug"]' &&
  r.data.creator_name === 'Dana Whitfield' && r.data.price_cents === 499, show(r))
r = await call('/public/products/does-not-exist-zzzz')
check('GET /public/products/unknown -> 404', isErr(r, 404, 'not_found', 'This product is not available'), show(r))

// ---- purchase
r = await call(`/public/products/${p.slug}/purchase`, { method: 'POST', json: { email: 'marcus@' } })
check('purchase invalid email -> 400 Enter a valid email', isErr(r, 400, 'validation_error', 'Enter a valid email'), show(r))
r = await call(`/public/products/${p.slug}/purchase`, { method: 'POST', json: { email: 'Marcus.Oyelaran@gmail.com' } })
const PURCHASE_KEYS = '["amount_cents","buyer_email","created_at","creator_name","file_name","product_name","product_slug","token"]'
check('POST purchase 201 Purchase shape', r.status === 201 && JSON.stringify(Object.keys(r.data).sort()) === PURCHASE_KEYS &&
  r.data.amount_cents === 499 && r.data.product_slug === p.slug && Z.test(r.data.created_at) && noForbidden(r.data), show(r))
check('purchase token >= 32 url-safe chars', /^[A-Za-z0-9_-]{32,}$/.test(r.data.token || ''), r.data.token)
const tok = r.data.token
r = await call(`/public/products/${p.slug}/purchase`, { method: 'POST', json: { email: 'marcus.oyelaran@gmail.com' } })
check('second purchase same email creates new purchase', r.status === 201 && r.data.token !== tok, show(r))
const tok2 = r.data.token

r = await call(`/public/purchases/${tok}`)
check('GET /public/purchases/{token} 200 shape', r.status === 200 && JSON.stringify(Object.keys(r.data).sort()) === PURCHASE_KEYS && r.data.file_name === 'brushes.txt', show(r))
r = await call('/public/purchases/made-up-token')
check('GET purchase unknown -> 404 Purchase not found', isErr(r, 404, 'not_found', 'Purchase not found'), show(r))

// ---- download
r = await call(`/public/purchases/${tok}/download`)
const cd = r.headers.get('content-disposition') || ''
check('download 200 raw bytes', r.status === 200 && r.text === 'BRUSHES-V1', show(r))
check('download Content-Disposition attachment; filename="brushes.txt"', /^attachment;\s*filename="brushes\.txt"/.test(cd), cd)
check('download Content-Type set', /application\/octet-stream|text\/plain/.test(r.headers.get('content-type') || ''), r.headers.get('content-type'))
r = await call('/public/purchases/made-up-token/download')
check('download unknown token -> 404 JSON', isErr(r, 404, 'not_found', 'Purchase not found'), show(r))

// ---- sales
r = await call('/sales', { token: tokenA })
check('GET /sales totals', r.status === 200 && r.data.sales_count === 2 && r.data.total_revenue_cents === 998, show(r))
const SALE_KEYS = '["amount_cents","buyer_email","created_at","id","product_id","product_name"]'
check('GET /sales row shape', (r.data.sales || []).every((s) => JSON.stringify(Object.keys(s).sort()) === SALE_KEYS && Z.test(s.created_at) && UUID.test(s.id)), show(r))
check('GET /sales newest first', r.data.sales?.[0]?.buyer_email === 'marcus.oyelaran@gmail.com' && r.data.sales[0].created_at >= r.data.sales[1].created_at, show(r))
r = await call('/sales', { token: demo })
check('demo /sales has 4 seeded sales, sums match, isolated', r.status === 200 && r.data.sales_count === 4 &&
  r.data.total_revenue_cents === r.data.sales.reduce((a, s) => a + s.amount_cents, 0) &&
  r.data.sales.every((s) => s.product_name !== 'Brush Pack Deluxe'), show(r))

// ---- PUT
r = await call(`/products/${p.id}`, { method: 'PUT', token: tokenA, form: productForm({ price_cents: 999, file: false }) })
check('PUT price only 200, name unchanged', r.status === 200 && r.data.price_cents === 999 && r.data.name === 'Brush Pack Deluxe' && r.data.slug === p.slug && productShape(r.data), show(r))
r = await call(`/products/${p.id}`, { method: 'PUT', token: tokenA, form: productForm({ name: 'Brush Pack Ultra', fileName: 'brushes-v2.txt', content: 'BRUSHES-V2' }) })
check('PUT rename + new file, slug stable', r.status === 200 && r.data.name === 'Brush Pack Ultra' && r.data.slug === p.slug && r.data.file_name === 'brushes-v2.txt', show(r))
r = await call(`/products/${p.id}`, { method: 'PUT', token: tokenA, form: productForm({ price_cents: -1, file: false }) })
check('PUT negative price -> 400', isErr(r, 400, 'validation_error', 'Price must be 0 or more'), show(r))
r = await call(`/products/${p.id}`, { method: 'PUT', token: tokenA, form: productForm({ name: '', file: false }) })
check('PUT empty name -> 400 validation_error', r.status === 400 && r.data.error === 'validation_error', show(r))
r = await call('/sales', { token: tokenA })
check('price change does not alter past amount_cents', r.data.sales?.every((s) => s.amount_cents === 499), show(r))
r = await call(`/public/purchases/${tok}/download`)
check('download serves current (replaced) file', r.status === 200 && r.text === 'BRUSHES-V2' && /brushes-v2\.txt/.test(r.headers.get('content-disposition') || ''), show(r))

// ---- unpublish
r = await call(`/products/${p.id}/unpublish`, { method: 'POST', token: tokenA })
check('POST unpublish 200 published:false', r.status === 200 && r.data.published === false, show(r))
r = await call(`/products/${p.id}/unpublish`, { method: 'POST', token: tokenA })
check('unpublish idempotent', r.status === 200 && r.data.published === false, show(r))
r = await call(`/public/products/${p.slug}`)
check('unpublished -> public 404', isErr(r, 404, 'not_found', 'This product is not available'), show(r))
r = await call(`/public/purchases/${tok2}/download`)
check('buyer download still works after unpublish', r.status === 200 && r.text === 'BRUSHES-V2', show(r))
r = await call(`/public/purchases/${tok2}`)
check('purchase page still works after unpublish', r.status === 200, show(r))

// ---- delete unsold
r = await call('/products', { method: 'POST', token: tokenA, form: productForm({ name: 'Throwaway', price_cents: 0 }) })
const throwaway = r.data
r = await call(`/products/${throwaway.id}`, { method: 'DELETE', token: tokenA })
check('DELETE unsold product -> 204 empty body', r.status === 204 && r.text === '', show(r))
r = await call(`/products/${throwaway.id}`, { token: tokenA })
check('deleted product -> 404', isErr(r, 404, 'not_found', 'Product not found'), show(r))
r = await call(`/products/${p.id}`, { method: 'DELETE', token: tokenA })
check('DELETE own product with sales -> 409', isErr(r, 409, 'has_sales', "Products with sales can't be deleted. Unpublish it instead."), show(r))

// ---- FastAPI 422 conversion
r = await call('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, form: 'not json' })
check('malformed JSON body -> not 422, error shape', r.status !== 422 && r.data && typeof r.data.error === 'string' && typeof r.data.message === 'string', show(r))

console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
