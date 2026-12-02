import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatMoney } from '../lib/money.js'

// One product on the dashboard, with its status and actions.
export default function ProductRow({ product, onPublish, onUnpublish, onDelete }) {
  const [copied, setCopied] = useState(false)
  // The public page lives on the frontend, not the backend.
  const publicUrl = `${window.location.origin}/p/${product.slug}`

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
    } catch {
      window.prompt('Copy this link:', publicUrl)
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <li className="row" data-testid="product-row">
      <div className="row-main">
        <div className="row-title">
          <strong>{product.name}</strong>
          <span className={product.published ? 'badge live' : 'badge'}>
            {product.published ? 'Published' : 'Draft'}
          </span>
        </div>
        <div className="muted small">
          {formatMoney(product.price_cents)} · {product.sales_count} sales ·{' '}
          {formatMoney(product.revenue_cents)} revenue
        </div>
        {product.published && (
          <div className="share">
            <a href={publicUrl} target="_blank" rel="noreferrer" data-testid="public-url">
              {publicUrl}
            </a>
            <button type="button" onClick={copyLink} data-testid="copy-link">
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        )}
      </div>
      <div className="actions">
        {product.published ? (
          <button type="button" onClick={() => onUnpublish(product)}>Unpublish</button>
        ) : (
          <button type="button" onClick={() => onPublish(product)}>Publish</button>
        )}
        <Link className="button" to={`/products/${product.id}/edit`}>Edit</Link>
        {product.sales_count === 0 && (
          <button type="button" className="danger" onClick={() => onDelete(product)}>Delete</button>
        )}
      </div>
    </li>
  )
}
