import { Link, Route, Routes } from 'react-router-dom'
import ExamList from './pages/ExamList.jsx'
import ExamForm from './pages/ExamForm.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import ProductForm from './pages/ProductForm.jsx'
import LoginPage from './pages/LoginPage.jsx'
import UserMenu from './components/UserMenu.jsx'
import { API_BASE_URL } from './services/api.js'
import { PHOTO_CREDIT } from './constants/stockPhotos.js'

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">T</span>
          <div>
            <h1>Tienda</h1>
            <p className="brand-sub">Catálogo en React consumiendo la API de Django</p>
          </div>
        </div>
        <nav className="nav">
          <Link to="/">Catálogo</Link>
          <Link to="/examenes">Exámenes</Link>
          <Link to="/productos/nuevo" className="nav-cta">Nuevo producto</Link>
          <UserMenu />
        </nav>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/productos/nuevo" element={<ProductForm />} />
          <Route path="/productos/:id/editar" element={<ProductForm />} />
          <Route path="/examenes" element={<ExamList />} />
          <Route path="/examenes/nuevo" element={<ExamForm />} />
          <Route path="/ingresar" element={<LoginPage />} />
        </Routes>
      </main>

      <footer className="footer">
        API: <code>{API_BASE_URL}</code> · Django REST Framework · Axios · Fotos:{' '}
        <a href={PHOTO_CREDIT.url} target="_blank" rel="noreferrer">{PHOTO_CREDIT.label}</a>
      </footer>
    </div>
  )
}
