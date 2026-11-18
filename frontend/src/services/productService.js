import api, { unwrapList } from './api.js'

const URL = '/catalog/products/'

/**
 * List products. Each one carries its nested category, so one request is
 * enough. `categoryId` filters on the server (?category=<id>).
 */
export async function listProducts({ categoryId } = {}) {
  const params = { page_size: 100 }
  if (categoryId) params.category = categoryId
  const { data } = await api.get(URL, { params })
  return unwrapList(data)
}

export async function getProduct(id) {
  const { data } = await api.get(`${URL}${id}/`)
  return data
}

/**
 * `product` is a FormData (because it carries the image) with: name,
 * description, price, stock, category_id and image (optional).
 */
export async function createProduct(product) {
  const { data } = await api.post(URL, product)
  return data
}

/** Update a product; if the FormData has no `image`, the current one is kept. */
export async function updateProduct(id, product) {
  const { data } = await api.patch(`${URL}${id}/`, product)
  return data
}

export async function deleteProduct(id) {
  await api.delete(`${URL}${id}/`)
}
