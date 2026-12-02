import { useState } from 'react'
import { dollarsToCents } from '../lib/money.js'

// Shared form for creating and editing a product.
// "initial" pre-fills the fields; "currentFileName" is shown when editing.
// onSubmit receives a ready-to-send FormData object.
export default function ProductForm({ initial = {}, currentFileName, onSubmit, isEdit }) {
  const [name, setName] = useState(initial.name || '')
  const [description, setDescription] = useState(initial.description || '')
  const [price, setPrice] = useState(initial.price || '')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const cents = dollarsToCents(price)
    if (cents === null) {
      setError('Price must be 0 or more')
      return
    }
    const form = new FormData()
    form.append('name', name)
    form.append('description', description)
    form.append('price_cents', String(cents))
    if (file) form.append('file', file)

    setBusy(true)
    try {
      await onSubmit(form)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="name">Name</label>
      <input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} />

      <label htmlFor="description">Description</label>
      <textarea id="description" name="description" rows={4}
        value={description} onChange={(e) => setDescription(e.target.value)} />

      <label htmlFor="price">Price (USD)</label>
      <input id="price" name="price" inputMode="decimal" placeholder="19.00"
        value={price} onChange={(e) => setPrice(e.target.value)} />

      <label htmlFor="file">File</label>
      {isEdit && currentFileName && (
        <p className="muted small" data-testid="current-file">
          Current file: {currentFileName} (choose a new one to replace it)
        </p>
      )}
      <input id="file" name="file" type="file" onChange={(e) => setFile(e.target.files[0] || null)} />

      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="primary" data-testid="save-product" disabled={busy}>
        Save product
      </button>
    </form>
  )
}
