import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export const authApi = {
  async config() {
    const { data } = await api.get('/auth/config')
    return data
  },
  async me() {
    const { data } = await api.get('/auth/me')
    return data
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload)
    return data
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload)
    return data
  },
  async google(idToken) {
    const { data } = await api.post('/auth/google', { idToken })
    return data
  },
  async logout() {
    const { data } = await api.post('/auth/logout')
    return data
  },
}

export const profileApi = {
  async get() {
    const { data } = await api.get('/profile')
    return data
  },
  async update(payload) {
    const { data } = await api.put('/profile', payload)
    return data
  },
  async changePassword(payload) {
    const { data } = await api.put('/profile/password', payload)
    return data
  },
}

export const taskApi = {
  async list(params, config = {}) {
    const { data } = await api.get('/tasks', { params, ...config })
    return data
  },
  async stats(config = {}) {
    const { data } = await api.get('/tasks/stats', config)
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

export const notificationApi = {
  async list() {
    const { data } = await api.get('/notifications')
    return data
  },
  async markRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`)
    return data
  },
  async markAllRead() {
    const { data } = await api.patch('/notifications/read-all')
    return data
  },
}

export const reminderApi = {
  async list() {
    const { data } = await api.get('/reminders')
    return data
  },
  async processDue() {
    const { data } = await api.post('/reminders/process')
    return data
  },
}

export function getApiErrorMessage(error) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || 'Unable to reach the TaskMate API. Check that the server is running.'
  }
  return 'Something went wrong. Please try again.'
}
