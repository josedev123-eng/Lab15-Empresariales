import api, { unwrapList } from './api.js'

const URL = '/catalog/categories/'

/** Lista todas las categorías (se usa para el filtro y para la lista desplegable). */
export async function listCategories() {
  const { data } = await api.get(URL, { params: { page_size: 100 } })
  return unwrapList(data)
}

export async function getCategory(id) {
  const { data } = await api.get(`${URL}${id}/`)
  return data
}

export async function createCategory(category) {
  const { data } = await api.post(URL, category)
  return data
}

export async function updateCategory(id, category) {
  const { data } = await api.put(`${URL}${id}/`, category)
  return data
}

export async function deleteCategory(id) {
  await api.delete(`${URL}${id}/`)
}
