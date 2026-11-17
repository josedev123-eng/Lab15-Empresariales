import api, { unwrapList } from './api.js'

const URL = '/catalog/products/'

/**
 * Lista los productos. Cada uno trae su categoría anidada, así que basta una
 * petición. `categoryId` filtra en el servidor (?category=<id>).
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
 * `product` es un FormData (porque lleva la imagen) con: name, description,
 * price, stock, category_id e image (opcional).
 */
export async function createProduct(product) {
  const { data } = await api.post(URL, product)
  return data
}

/** Modifica un producto; si el FormData no trae `image`, se conserva la actual. */
export async function updateProduct(id, product) {
  const { data } = await api.patch(`${URL}${id}/`, product)
  return data
}

export async function deleteProduct(id) {
  await api.delete(`${URL}${id}/`)
}
