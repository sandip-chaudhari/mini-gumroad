import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApi } from '../auth/SessionProvider.jsx'
import ProductForm from '../components/ProductForm.jsx'
import { centsToDollars } from '../lib/money.js'

export default function EditProductPage() {
  const { id } = useParams()
  const api = useApi()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getProduct(id).then(setProduct).catch((err) => setError(err.message))
  }, [api, id])

  async function handleSubmit(form) {
    await api.updateProduct(id, form)
    navigate('/dashboard')
  }

  if (error) return <p className="error" role="alert">{error}</p>
  if (!product) return <p className="muted">Loading...</p>

  return (
    <div className="card">
      <h1>Edit product</h1>
      <ProductForm
        isEdit
        initial={{
          name: product.name,
          description: product.description,
          price: centsToDollars(product.price_cents),
        }}
        currentFileName={product.file_name}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
