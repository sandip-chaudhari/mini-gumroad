import { Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header.jsx'
import ProtectedRoute from './auth/ProtectedRoute.jsx'
import LoginPage from './auth/LoginPage.jsx'
import SignupPage from './auth/SignupPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import NewProductPage from './pages/NewProductPage.jsx'
import EditProductPage from './pages/EditProductPage.jsx'
import SalesPage from './pages/SalesPage.jsx'
import PublicProductPage from './pages/PublicProductPage.jsx'
import PurchasePage from './pages/PurchasePage.jsx'

// Every screen in the app. Creator screens are wrapped in ProtectedRoute;
// buyer screens (/p/:slug and /purchase/:token) are open to everyone.
const protect = (page) => <ProtectedRoute>{page}</ProtectedRoute>

export default function App() {
  return (
    <>
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={protect(<DashboardPage />)} />
          <Route path="/products/new" element={protect(<NewProductPage />)} />
          <Route path="/products/:id/edit" element={protect(<EditProductPage />)} />
          <Route path="/sales" element={protect(<SalesPage />)} />
          <Route path="/p/:slug" element={<PublicProductPage />} />
          <Route path="/purchase/:token" element={<PurchasePage />} />
          <Route path="*" element={<p className="muted">Page not found</p>} />
        </Routes>
      </main>
    </>
  )
}
