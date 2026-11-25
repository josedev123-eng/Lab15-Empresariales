// The cart survives page reloads because it is saved in the browser.
const KEY = 'shop.cart'

export function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(saved) ? saved.filter((line) => line?.productId && line.quantity > 0) : []
  } catch {
    return []
  }
}

export function saveCart(lines) {
  localStorage.setItem(KEY, JSON.stringify(lines))
}

export const CART_STORAGE_KEY = KEY
