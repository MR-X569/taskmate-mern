import assert from 'node:assert/strict'
import test from 'node:test'
import 'dotenv/config'
import mongoose from 'mongoose'
import app from '../app.js'
import { connectDatabase } from '../config/database.js'
import { Task } from '../models/task.model.js'

const testPrefix = `__taskmate_test_${process.pid}_${Date.now()}`
let server
let baseUrl
const createdIds = []

test.before(async () => {
  await connectDatabase()
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

test.after(async () => {
  if (createdIds.length > 0) {
    await Task.deleteMany({ _id: { $in: createdIds } })
  }
  await mongoose.disconnect()
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
})

test('health endpoint returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok', database: 'taskmate' })
})

test('CRUD, filtering, sorting, stats, and validation work', async () => {
  const createResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `${testPrefix}_create`,
      description: 'Integration test task',
      priority: 'High',
      status: 'Pending',
      category: 'Projects',
      dueDate: '2026-12-20',
    }),
  })
  assert.equal(createResponse.status, 201)
  const created = await createResponse.json()
  createdIds.push(created._id)

  const getResponse = await fetch(`${baseUrl}/api/tasks/${created._id}`)
  assert.equal(getResponse.status, 200)
  assert.equal((await getResponse.json()).title, created.title)

  const updateResponse = await fetch(`${baseUrl}/api/tasks/${created._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Completed', priority: 'Low' }),
  })
  assert.equal(updateResponse.status, 200)
  const updated = await updateResponse.json()
  assert.equal(updated.status, 'Completed')
  assert.equal(updated.priority, 'Low')

  const filteredResponse = await fetch(
    `${baseUrl}/api/tasks?status=Completed&priority=Low&search=${encodeURIComponent(testPrefix)}&sort=dueDate`,
  )
  assert.equal(filteredResponse.status, 200)
  const filtered = await filteredResponse.json()
  assert.equal(filtered.some((task) => task._id === created._id), true)

  const statsResponse = await fetch(`${baseUrl}/api/tasks/stats`)
  assert.equal(statsResponse.status, 200)
  const stats = await statsResponse.json()
  assert.equal(typeof stats.total, 'number')
  assert.equal(typeof stats.completed, 'number')

  const invalidResponse = await fetch(`${baseUrl}/api/tasks/not-an-id`)
  assert.equal(invalidResponse.status, 400)

  const missingResponse = await fetch(
    `${baseUrl}/api/tasks/507f1f77bcf86cd799439011`,
  )
  assert.equal(missingResponse.status, 404)

  const validationResponse = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: '', status: 'Unknown', category: 'Unknown' }),
  })
  assert.equal(validationResponse.status, 400)

  const deleteResponse = await fetch(`${baseUrl}/api/tasks/${created._id}`, {
    method: 'DELETE',
  })
  assert.equal(deleteResponse.status, 200)
  createdIds.splice(createdIds.indexOf(created._id), 1)

  const deletedGetResponse = await fetch(`${baseUrl}/api/tasks/${created._id}`)
  assert.equal(deletedGetResponse.status, 404)
})
