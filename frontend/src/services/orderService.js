import api, { unwrapList } from './api.js'

const URL = '/orders/'

/** "My orders": the server returns only the orders of the token owner. */
export async function listMyOrders() {
  const { data } = await api.get(URL, { params: { page_size: 100 } })
  return unwrapList(data)
}

export async function getOrder(id) {
  const { data } = await api.get(`${URL}${id}/`)
  return data
}

/**
 * Create an order. Only product and quantity are sent: the server sets the
 * prices, calculates the total and discounts the stock.
 */
export async function createOrder(lines) {
  const items = lines.map(({ productId, quantity }) => ({ product_id: productId, quantity }))
  const { data } = await api.post(URL, { items })
  return data
}
