import { HERO_PHOTO } from '../constants/stockPhotos.js'

export default function CatalogHero() {
  return (
    <section className="hero" style={{ backgroundImage: `url(${HERO_PHOTO})` }}>
      <div className="hero-overlay">
        <p className="hero-kicker">Tienda en línea</p>
        <h2>Tecnología, hogar y deportes en un solo lugar</h2>
        <p className="hero-text">Explora el catálogo y filtra por categoría.</p>
      </div>
    </section>
  )
}
