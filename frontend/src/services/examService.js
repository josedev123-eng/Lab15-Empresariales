import api, { unwrapList } from './api.js'

const URL = '/quiz/exams/'

/** Devuelve la lista de exámenes (laboratorio 12). */
export async function listExams() {
  const { data } = await api.get(URL)
  return unwrapList(data)
}

/** Crea un examen y devuelve el objeto creado. */
export async function createExam(exam) {
  const { data } = await api.post(URL, exam)
  return data
}

/** Elimina un examen por su identificador. */
export async function deleteExam(id) {
  await api.delete(`${URL}${id}/`)
}
