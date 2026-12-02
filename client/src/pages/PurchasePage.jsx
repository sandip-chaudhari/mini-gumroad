import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { downloadUrl, publicApi } from '../api/client.js'
import { formatMoney } from '../lib/money.js'

// The buyer's receipt and download page. The token in the URL is the proof of purchase.
export default function PurchasePage() {
  const { token } = useParams()
  const [purchase, setPurchase] = useState(null)
  const [notFound, setNotFound] = useState('')

  useEffect(() => {
    publicApi.getPurchase(token).then(setPurchase).catch((err) => setNotFound(err.message))
  }, [token])

  if (notFound) return <div className="card narrow"><h1>{notFound}</h1></div>
  if (!purchase) return <p className="muted">Loading...</p>

  return (
    <div className="card narrow">
      <h1>Thanks for your purchase!</h1>
      <p><strong>{purchase.product_name}</strong> <span className="muted">by {purchase.creator_name}</span></p>
      <p>Amount paid: <span data-testid="purchase-amount">{formatMoney(purchase.amount_cents)}</span></p>
      <p>Sent to: <span data-testid="purchase-email">{purchase.buyer_email}</span></p>
      {/* A plain link, so the browser handles the file download itself. */}
      <a className="button primary" href={downloadUrl(purchase.token)} data-testid="download-link">
        Download
      </a>
      <p className="muted small">{purchase.file_name} · Bookmark this page to download again later.</p>
    </div>
  )
}
