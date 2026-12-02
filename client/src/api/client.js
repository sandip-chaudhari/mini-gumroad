// Every call to the backend goes through this file.
// The API base lives here and only here.
export const API_BASE = 'http://localhost:8000'

// Low-level request helper. Throws an Error whose .message is the server's
// own "message" field, so pages can show it to the user word for word.
async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (body instanceof FormData) {
    payload = body // the browser sets the multipart Content-Type itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(API_BASE + path, { method, headers, body: payload })
  } catch {
    const err = new Error('Could not reach the server. Is the backend running on port 8000?')
    err.status = 0
    throw err
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

// Public calls: auth and buyer pages. No token needed.
export const publicApi = {
  signup: (name, email, password) =>
    request('/auth/signup', { method: 'POST', body: { name, email, password } }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),
  me: (token) => request('/auth/me', { token }),
  getPublicProduct: (slug) => request(`/public/products/${encodeURIComponent(slug)}`),
  purchase: (slug, email) =>
    request(`/public/products/${encodeURIComponent(slug)}/purchase`, {
      method: 'POST',
      body: { email },
    }),
  getPurchase: (token) => request(`/public/purchases/${encodeURIComponent(token)}`),
}

// The download is a plain link, not a fetch. This builds its URL.
export function downloadUrl(token) {
  return `${API_BASE}/public/purchases/${encodeURIComponent(token)}/download`
}

// Creator calls. All need the signed-in user's token.
// onUnauthorized runs on any 401 so the app can sign the user out.
export function creatorApi(token, onUnauthorized) {
  const call = async (path, options = {}) => {
    try {
      return await request(path, { ...options, token })
    } catch (err) {
      if (err.status === 401 && onUnauthorized) onUnauthorized()
      throw err
    }
  }
  return {
    listProducts: () => call('/products'),
    getProduct: (id) => call(`/products/${id}`),
    createProduct: (formData) => call('/products', { method: 'POST', body: formData }),
    updateProduct: (id, formData) => call(`/products/${id}`, { method: 'PUT', body: formData }),
    publish: (id) => call(`/products/${id}/publish`, { method: 'POST' }),
    unpublish: (id) => call(`/products/${id}/unpublish`, { method: 'POST' }),
    deleteProduct: (id) => call(`/products/${id}`, { method: 'DELETE' }),
    listSales: () => call('/sales'),
  }
}
