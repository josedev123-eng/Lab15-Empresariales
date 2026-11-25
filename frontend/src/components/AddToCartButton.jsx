import { useCart } from '../hooks/useCart.js'

/** Adds a product to the shared cart, without going over the stock. */
export default function AddToCartButton({ product, quantity = 1, className = 'btn btn-primary' }) {
  const { addItem, quantityOf } = useCart()
  const inCart = quantityOf(product.id)
  const soldOut = product.stock <= 0
  const full = inCart >= product.stock

  let label = 'Agregar al carrito'
  if (soldOut) label = 'Agotado'
  else if (full) label = 'Máximo en el carrito'
  else if (inCart > 0) label = `Agregar otro (${inCart})`

  return (
    <button
      type="button"
      className={className}
      disabled={soldOut || full}
      onClick={() => addItem(product, quantity)}
    >
      {label}
    </button>
  )
}
