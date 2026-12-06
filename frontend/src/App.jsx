import { Link, NavLink, Route, Routes } from 'react-router-dom'
import ExamList from './pages/ExamList.jsx'
import ExamForm from './pages/ExamForm.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import ProductForm from './pages/ProductForm.jsx'
import ProductDetailPage from './pages/ProductDetailPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyOrdersPage from './pages/MyOrdersPage.jsx'
import CartPage from './pages/CartPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import StaffRoute from './components/StaffRoute.jsx'
import UserMenu from './components/UserMenu.jsx'
import CartButton from './components/CartButton.jsx'
import { useAuth } from './hooks/useAuth.js'
import { API_BASE_URL } from './services/api.js'
import { PHOTO_CREDIT } from './constants/stockPhotos.js'

export default function App() {
  const { isAuthenticated, isStaff } = useAuth()

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">T</span>
          <div>
            <h1>Tienda</h1>
            <p className="brand-sub">Catálogo en React consumiendo la API de Django</p>
          </div>
        </Link>
        <nav className="nav">
          <NavLink to="/" end>Catálogo</NavLink>
          {isAuthenticated && <NavLink to="/mis-pedidos">Mis pedidos</NavLink>}
          <NavLink to="/examenes">Exámenes</NavLink>
          {isStaff && <Link to="/productos/nuevo" className="nav-cta">Nuevo producto</Link>}
          <CartButton />
          <UserMenu />
        </nav>
      </header>

      <main className="content">
        <Routes>
          {/* Public screens */}
          <Route path="/" element={<CatalogPage />} />
          <Route path="/productos/:id" element={<ProductDetailPage />} />
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/ingresar" element={<LoginPage />} />
          <Route path="/examenes" element={<ExamList />} />

          {/* Screens that need an identity (the API checks it too) */}
          <Route element={<ProtectedRoute />}>
            <Route path="/mis-pedidos" element={<MyOrdersPage />} />
          </Route>

          {/* Screens for shop staff only (the API answers 403 to customers) */}
          <Route element={<StaffRoute />}>
            <Route path="/productos/nuevo" element={<ProductForm />} />
            <Route path="/productos/:id/editar" element={<ProductForm />} />
            <Route path="/examenes/nuevo" element={<ExamForm />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <footer className="footer">
        API: <code>{API_BASE_URL}</code> · Django REST Framework · Axios · Fotos:{' '}
        <a href={PHOTO_CREDIT.url} target="_blank" rel="noreferrer">{PHOTO_CREDIT.label}</a>
      </footer>
    </div>
  )
}
