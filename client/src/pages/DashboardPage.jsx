import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../auth/SessionProvider.jsx'
import ProductRow from '../components/ProductRow.jsx'

// The creator's list of products.
export default function DashboardPage() {
  const api = useApi()
  const [products, setProducts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listProducts().then((data) => setProducts(data.products)).catch((err) => setError(err.message))
  }, [api])

  // Swap one updated product into the list.
  const replace = (updated) =>
    setProducts((list) => list.map((p) => (p.id === updated.id ? updated : p)))

  async function run(action) {
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message)
    }
  }

  const publish = (p) => run(async () => replace(await api.publish(p.id)))
  const unpublish = (p) => run(async () => replace(await api.unpublish(p.id)))
  const remove = (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return
    run(async () => {
      await api.deleteProduct(p.id)
      setProducts((list) => list.filter((x) => x.id !== p.id))
    })
  }

  return (
    <div>
      <div className="page-head">
        <h1>Products</h1>
        <Link className="button primary" to="/products/new" data-testid="new-product-button">
          New product
        </Link>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {products === null && !error && <p className="muted">Loading...</p>}
      {products && products.length === 0 && <p className="empty">No products yet</p>}
      {products && products.length > 0 && (
        <ul className="list">
          {products.map((p) => (
            <ProductRow key={p.id} product={p} onPublish={publish} onUnpublish={unpublish} onDelete={remove} />
          ))}
        </ul>
      )}
    </div>
  )
}
