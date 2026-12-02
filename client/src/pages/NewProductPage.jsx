import { useNavigate } from 'react-router-dom'
import { useApi } from '../auth/SessionProvider.jsx'
import ProductForm from '../components/ProductForm.jsx'

export default function NewProductPage() {
  const api = useApi()
  const navigate = useNavigate()

  async function handleSubmit(form) {
    await api.createProduct(form)
    navigate('/dashboard')
  }

  return (
    <div className="card">
      <h1>New product</h1>
      <ProductForm onSubmit={handleSubmit} />
    </div>
  )
}
