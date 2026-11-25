import { NavLink } from 'react-router-dom'
import { useCart } from '../hooks/useCart.js'

/** Cart link with the counter, visible in the header on every screen. */
export default function CartButton() {
  const { count } = useCart()
  return (
    <NavLink to="/carrito" className="cart-button" aria-label={`Carrito: ${count} artículo(s)`}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 2h2.2l2.6 11.2A2 2 0 0 0 9.7 15H18a2 2 0 0 0 1.9-1.4L22 7H6.4L5.9 4.8A2 2 0 0 0 4 3.2V2H3Z"
        />
      </svg>
      Carrito
      <span className={count > 0 ? 'cart-count' : 'cart-count cart-count-empty'}>{count}</span>
    </NavLink>
  )
}
