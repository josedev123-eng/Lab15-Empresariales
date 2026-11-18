import api, { unwrapList } from './api.js'

const URL = '/quiz/exams/'

/** Return the list of exams (lab 12). */
export async function listExams() {
  const { data } = await api.get(URL)
  return unwrapList(data)
}

/** Create an exam and return the created object. */
export async function createExam(exam) {
  const { data } = await api.post(URL, exam)
  return data
}

/** Delete an exam by its id. */
export async function deleteExam(id) {
  await api.delete(`${URL}${id}/`)
}
