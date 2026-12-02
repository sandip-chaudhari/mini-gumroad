import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { publicApi } from '../api/client.js'
import { formatMoney } from '../lib/money.js'

// What a buyer sees when they open a shared link. No sign-in needed.
export default function PublicProductPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [notFound, setNotFound] = useState('')
  const [checkingOut, setCheckingOut] = useState(false)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    publicApi.getPublicProduct(slug).then(setProduct).catch((err) => setNotFound(err.message))
  }, [slug])

  async function handlePay(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const purchase = await publicApi.purchase(slug, email)
      navigate(`/purchase/${purchase.token}`)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (notFound) return <div className="card narrow"><h1>{notFound}</h1></div>
  if (!product) return <p className="muted">Loading...</p>

  const free = product.price_cents === 0
  const price = formatMoney(product.price_cents)

  return (
    <div className="card narrow">
      <h1>{product.name}</h1>
      <p className="muted">by {product.creator_name}</p>
      <p className="description">{product.description}</p>
      <p className="price" data-testid="product-price">{price}</p>

      {!checkingOut ? (
        <button type="button" className="primary" data-testid="buy-button" onClick={() => setCheckingOut(true)}>
          {free ? 'Get it free' : `Buy for ${price}`}
        </button>
      ) : (
        <form onSubmit={handlePay} noValidate>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <p className="muted small">Test checkout: no card is charged</p>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="primary" data-testid="pay-button" disabled={busy}>
            {free ? 'Get it free' : `Pay ${price}`}
          </button>
        </form>
      )}
    </div>
  )
}
