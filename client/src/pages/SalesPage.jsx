import { useEffect, useState } from 'react'
import { useApi } from '../auth/SessionProvider.jsx'
import { formatMoney } from '../lib/money.js'

// The creator's sales, newest first (the server already sorts them).
export default function SalesPage() {
  const api = useApi()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listSales().then(setData).catch((err) => setError(err.message))
  }, [api])

  if (error) return <p className="error" role="alert">{error}</p>
  if (!data) return <p className="muted">Loading...</p>

  return (
    <div>
      <h1>Sales</h1>
      <div className="stats">
        <div className="stat">
          <div className="muted small">Total revenue</div>
          <div className="stat-value" data-testid="total-revenue">{formatMoney(data.total_revenue_cents)}</div>
        </div>
        <div className="stat">
          <div className="muted small">Sales</div>
          <div className="stat-value" data-testid="sales-count">{data.sales_count}</div>
        </div>
      </div>
      {data.sales.length === 0 ? (
        <p className="empty">No sales yet</p>
      ) : (
        <table className="table">
          <thead>
            <tr><th>Date</th><th>Product</th><th>Buyer</th><th>Amount</th></tr>
          </thead>
          <tbody>
            {data.sales.map((s) => (
              <tr key={s.id} data-testid="sale-row">
                <td>{new Date(s.created_at).toLocaleString()}</td>
                <td>{s.product_name}</td>
                <td>{s.buyer_email}</td>
                <td>{formatMoney(s.amount_cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
