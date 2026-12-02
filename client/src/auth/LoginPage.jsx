import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from './SessionProvider.jsx'

export default function LoginPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email, password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card narrow">
      <h1>Welcome back</h1>
      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" data-testid="email-input"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" data-testid="password-input"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="primary" data-testid="login-button" disabled={busy}>
          Log in
        </button>
      </form>
      <p className="muted">
        New here? <Link to="/signup" data-testid="go-to-signup">Create account</Link>
      </p>
    </div>
  )
}
