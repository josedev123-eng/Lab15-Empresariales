import { createContext, useEffect, useMemo, useReducer } from 'react'
import { CART_STORAGE_KEY, loadCart, saveCart } from '../services/cartStorage.js'

export const CartContext = createContext(null)

/**
 * Each line keeps what the cart screen needs to draw itself without asking
 * the API again: id, name, price, image and the stock seen when it was added.
 */
function toLine(product, quantity) {
  return {
    productId: product.id,
    name: product.name,
    price: Number(product.price),
    image: product.image ?? null,
    stock: product.stock,
    quantity,
  }
}

function clamp(quantity, stock) {
  return Math.max(1, Math.min(quantity, stock || 1, 99))
}

function cartReducer(lines, action) {
  switch (action.type) {
    case 'add': {
      const existing = lines.find((line) => line.productId === action.product.id)
      if (existing) {
        return lines.map((line) => (line.productId === action.product.id
          ? { ...line, stock: action.product.stock, quantity: clamp(line.quantity + action.quantity, action.product.stock) }
          : line))
      }
      return [...lines, toLine(action.product, clamp(action.quantity, action.product.stock))]
    }
    case 'setQuantity':
      return lines.map((line) => (line.productId === action.productId
        ? { ...line, quantity: clamp(action.quantity, line.stock) }
        : line))
    case 'remove':
      return lines.filter((line) => line.productId !== action.productId)
    case 'clear':
      return []
    case 'replace':
      return action.lines
    default:
      return lines
  }
}

/**
 * The cart is shared state: it lives above the routes, so the catalog, the
 * detail, the header and the cart screen all read the same lines.
 */
export function CartProvider({ children }) {
  const [lines, dispatch] = useReducer(cartReducer, undefined, loadCart)

  // Every change is saved in localStorage, so a reload keeps the cart.
  useEffect(() => {
    saveCart(lines)
  }, [lines])

  // Another tab changed the cart: show the same lines here.
  useEffect(() => {
    function sync(event) {
      if (event.key === CART_STORAGE_KEY) dispatch({ type: 'replace', lines: loadCart() })
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const value = useMemo(() => {
    const count = lines.reduce((sum, line) => sum + line.quantity, 0)
    // Provisional: the server sets the real prices and total when the order is created.
    const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
    return {
      lines,
      count,
      total,
      addItem: (product, quantity = 1) => dispatch({ type: 'add', product, quantity }),
      setQuantity: (productId, quantity) => dispatch({ type: 'setQuantity', productId, quantity }),
      removeItem: (productId) => dispatch({ type: 'remove', productId }),
      clear: () => dispatch({ type: 'clear' }),
      quantityOf: (productId) => lines.find((line) => line.productId === productId)?.quantity ?? 0,
    }
  }, [lines])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
