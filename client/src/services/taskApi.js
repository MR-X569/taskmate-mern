import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const taskApi = {
  async list(params) {
    const { data } = await api.get('/tasks', { params })
    return data
  },
  async stats() {
    const { data } = await api.get('/tasks/stats')
    return data
  },
  async create(task) {
    const { data } = await api.post('/tasks', task)
    return data
  },
  async update(id, task) {
    const { data } = await api.put(`/tasks/${id}`, task)
    return data
  },
  async remove(id) {
    const { data } = await api.delete(`/tasks/${id}`)
    return data
  },
}

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || 'Unable to reach the TaskMate API. Check that the server is running.'
  }
  return 'Something went wrong. Please try again.'
}
