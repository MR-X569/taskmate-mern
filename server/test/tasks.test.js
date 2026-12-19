import assert from 'node:assert/strict'
import test from 'node:test'
import 'dotenv/config'
import mongoose from 'mongoose'
import app from '../app.js'
import { connectDatabase } from '../config/database.js'
import { Task } from '../models/task.model.js'
import { errorHandler } from '../middleware/error.middleware.js'

const testPrefix = `__taskmate_test_${process.pid}_${Date.now()}`
const testDatabaseName = `taskmate_test_${process.pid}_${Date.now()}`
let server
let baseUrl
const createdIds = []
let currentTestIds = []

test.before(async () => {
  const testDatabaseUrl = new URL(
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/taskmate',
  )
  testDatabaseUrl.pathname = `/${testDatabaseName}`
  await connectDatabase(testDatabaseUrl.toString())
  if (mongoose.connection.name !== testDatabaseName) {
    throw new Error('Refusing to run tests against a non-test database')
  }
  server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

test.beforeEach(() => {
  currentTestIds = []
})

test.afterEach(async () => {
  if (currentTestIds.length > 0) {
    await Task.deleteMany({ _id: { $in: currentTestIds } })
    for (const id of currentTestIds) {
      const index = createdIds.indexOf(id)
      if (index !== -1) createdIds.splice(index, 1)
    }
  }
})

test.after(async () => {
  if (createdIds.length > 0) {
    await Task.deleteMany({ _id: { $in: createdIds } })
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve))
  }
  if (
    mongoose.connection.readyState === 1 &&
    mongoose.connection.name === testDatabaseName
  ) {
    await mongoose.connection.dropDatabase()
    const { databases } = await mongoose.connection.db.admin().listDatabases({
      nameOnly: true,
    })
    assert.equal(
      databases.some((database) => database.name === testDatabaseName),
      false,
      'test database should be dropped after the suite',
    )
  }
  await mongoose.disconnect()
})

function addCreatedId(id) {
  createdIds.push(id)
  currentTestIds.push(id)
}

async function createTask(overrides = {}) {
  const response = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `${testPrefix}_${Math.random().toString(36).slice(2)}`,
      ...overrides,
    }),
  })
  const task = await response.json()
  assert.equal(response.status, 201, JSON.stringify(task))
  addCreatedId(task._id)
  return task
}

async function getStats() {
  const response = await fetch(`${baseUrl}/api/tasks/stats`)
  assert.equal(response.status, 200)
  return response.json()
}

test('model validation covers required, trimmed, bounded, enumerated, default and optional fields', async () => {
  const missingTitle = new Task({})
  await assert.rejects(missingTitle.validate(), (error) => {
    assert.match(error.errors.title.message, /required/i)
    return true
  })

  const trimmed = new Task({
    title: '  A trimmed title  ',
    priority: 'High',
    status: 'In Progress',
    category: 'Study',
  })
  await trimmed.validate()
  assert.equal(trimmed.title, 'A trimmed title')

  const maximumTitle = new Task({ title: 'x'.repeat(100) })
  await maximumTitle.validate()
  const tooLongTitle = new Task({ title: 'x'.repeat(101) })
  await assert.rejects(tooLongTitle.validate(), (error) => {
    assert.ok(error.errors.title)
    return true
  })

  const invalidPriority = new Task({ title: 'Valid title', priority: 'Urgent' })
  await assert.rejects(invalidPriority.validate(), (error) => {
    assert.ok(error.errors.priority)
    return true
  })
  const invalidStatus = new Task({ title: 'Valid title', status: 'Blocked' })
  await assert.rejects(invalidStatus.validate(), (error) => {
    assert.ok(error.errors.status)
    return true
  })
  const invalidCategory = new Task({ title: 'Valid title', category: 'Other' })
  await assert.rejects(invalidCategory.validate(), (error) => {
    assert.ok(error.errors.category)
    return true
  })

  const defaults = new Task({ title: 'Defaults' })
  assert.equal(defaults.priority, 'Medium')
  assert.equal(defaults.status, 'Pending')
  assert.equal(defaults.category, 'Personal')
  assert.equal(defaults.description, '')
  assert.equal(defaults.dueDate, null)
  await defaults.validate()

  const optionalFields = new Task({ title: 'Optional', description: 'Optional text' })
  await optionalFields.validate()
  assert.equal(optionalFields.dueDate, null)

  const invalidDate = new Task({ title: 'Invalid date', dueDate: 'not-a-date' })
  await assert.rejects(invalidDate.validate(), (error) => {
    assert.ok(error.errors.dueDate)
    return true
  })
})

test('health endpoint returns service status', async () => {
  const response = await fetch(`${baseUrl}/api/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), {
    status: 'ok',
    database: mongoose.connection.name,
  })
})

test('statistics report exact empty database counts', async () => {
  assert.deepEqual(await getStats(), {
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  })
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
  addCreatedId(created._id)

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
  currentTestIds.splice(currentTestIds.indexOf(created._id), 1)
  createdIds.splice(createdIds.indexOf(created._id), 1)

  const deletedGetResponse = await fetch(`${baseUrl}/api/tasks/${created._id}`)
  assert.equal(deletedGetResponse.status, 404)
})

test('PUT validates values and leaves a task unchanged for an empty update', async () => {
  const task = await createTask({ title: `${testPrefix}_update`, description: 'original' })
  const emptyUpdate = await fetch(`${baseUrl}/api/tasks/${task._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  assert.equal(emptyUpdate.status, 200)
  assert.equal((await emptyUpdate.json()).description, 'original')

  for (const body of [
    { priority: 'Urgent' },
    { status: 'Blocked' },
    { title: 'x'.repeat(101) },
  ]) {
    const invalidUpdate = await fetch(`${baseUrl}/api/tasks/${task._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(invalidUpdate.status, 400)
  }

  const malformedUpdate = await fetch(`${baseUrl}/api/tasks/${task._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: '{"status":',
  })
  assert.equal(malformedUpdate.status, 400)
})

test('invalid and missing IDs are handled for GET, PUT and DELETE', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const invalid = await fetch(`${baseUrl}/api/tasks/not-an-object-id`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(method === 'PUT' ? { body: '{}' } : {}),
    })
    assert.equal(invalid.status, 400, `${method} invalid ID`)

    const missing = await fetch(
      `${baseUrl}/api/tasks/507f1f77bcf86cd799439011`,
      {
        method,
        headers: { 'Content-Type': 'application/json' },
        ...(method === 'PUT' ? { body: '{}' } : {}),
      },
    )
    assert.equal(missing.status, 404, `${method} missing task`)
  }
})

test('status, priority, search, empty results and invalid filters work independently', async () => {
  const pending = await createTask({
    title: `${testPrefix}_searchable Alpha`,
    description: 'Distinctive description phrase',
    category: 'Study',
    status: 'Pending',
    priority: 'High',
  })
  const inProgress = await createTask({
    title: `${testPrefix}_Beta`,
    category: 'Work',
    status: 'In Progress',
    priority: 'Low',
  })
  await createTask({
    title: `${testPrefix}_Gamma`,
    category: 'Projects',
    status: 'Completed',
    priority: 'Medium',
  })

  for (const [query, expectedId] of [
    ['status=Pending', pending._id],
    ['priority=Low', inProgress._id],
  ]) {
    const response = await fetch(`${baseUrl}/api/tasks?${query}`)
    assert.equal(response.status, 200)
    const tasks = await response.json()
    assert.ok(tasks.some((task) => task._id === expectedId))
    assert.ok(tasks.every((task) =>
      query.startsWith('status=')
        ? task.status === 'Pending'
        : task.priority === 'Low',
    ))
  }

  const caseInsensitive = await fetch(
    `${baseUrl}/api/tasks?search=${encodeURIComponent('sEaRcHaBlE aLpHa')}`,
  )
  assert.ok((await caseInsensitive.json()).some((task) => task._id === pending._id))

  const descriptionSearch = await fetch(
    `${baseUrl}/api/tasks?search=${encodeURIComponent('distinctive DESCRIPTION')}`,
  )
  assert.ok((await descriptionSearch.json()).some((task) => task._id === pending._id))

  const categorySearch = await fetch(
    `${baseUrl}/api/tasks?search=${encodeURIComponent('projects')}`,
  )
  assert.ok((await categorySearch.json()).some((task) => task.category === 'Projects'))

  const noResults = await fetch(
    `${baseUrl}/api/tasks?search=${encodeURIComponent(`${testPrefix}_absent`)}`,
  )
  assert.deepEqual(await noResults.json(), [])

  for (const query of ['status=Unknown', 'priority=Urgent']) {
    const invalidFilter = await fetch(`${baseUrl}/api/tasks?${query}`)
    assert.equal(invalidFilter.status, 400)
  }
})

test('due-date sorting handles both directions, missing dates and invalid sort values', async () => {
  const early = await createTask({
    title: `${testPrefix}_early`,
    dueDate: '2031-01-01',
  })
  const late = await createTask({
    title: `${testPrefix}_late`,
    dueDate: '2031-12-31',
  })
  const noDate = await createTask({ title: `${testPrefix}_no_date` })
  const search = encodeURIComponent(testPrefix)

  const ascendingResponse = await fetch(
    `${baseUrl}/api/tasks?search=${search}&sort=dueDate:asc`,
  )
  const ascending = await ascendingResponse.json()
  assert.equal(ascendingResponse.status, 200)
  assert.deepEqual(
    ascending.slice(0, 3).map((task) => task._id),
    [noDate._id, early._id, late._id],
  )

  const descendingResponse = await fetch(
    `${baseUrl}/api/tasks?search=${search}&sort=dueDate:desc`,
  )
  const descending = await descendingResponse.json()
  assert.equal(descendingResponse.status, 200)
  assert.deepEqual(
    descending.slice(0, 3).map((task) => task._id),
    [late._id, early._id, noDate._id],
  )

  const invalidSort = await fetch(`${baseUrl}/api/tasks?sort=unknown`)
  assert.equal(invalidSort.status, 400)
})

test('statistics count exact statuses and overdue tasks', async () => {
  await createTask({ title: `${testPrefix}_overdue`, dueDate: '2000-01-01', status: 'Pending' })
  await createTask({ title: `${testPrefix}_pending`, status: 'Pending' })
  await createTask({ title: `${testPrefix}_progress`, status: 'In Progress' })
  await createTask({ title: `${testPrefix}_completed`, status: 'Completed', dueDate: '2000-01-01' })

  assert.deepEqual(await getStats(), {
    total: 4,
    pending: 2,
    inProgress: 1,
    completed: 1,
    overdue: 1,
  })
})

test('invalid date input returns a validation response', async () => {
  const response = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: `${testPrefix}_bad_date`, dueDate: 'not-a-date' }),
  })
  assert.equal(response.status, 400)
})

test('unknown routes and malformed JSON use error responses', async () => {
  const unknownRoute = await fetch(`${baseUrl}/api/not-a-route`)
  assert.equal(unknownRoute.status, 404)
  assert.match((await unknownRoute.json()).message, /route not found/i)

  const malformedJson = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"title":',
  })
  assert.equal(malformedJson.status, 400)
})

test('unexpected database errors become server errors without requiring a database fault', () => {
  const error = new Error('test database failure')
  const result = {}
  const res = {
    headersSent: false,
    status(status) {
      result.status = status
      return this
    },
    json(body) {
      result.body = body
      return this
    },
  }

  errorHandler(error, {}, res, (nextError) => {
    throw nextError
  })
  assert.equal(result.status, 500)
  assert.deepEqual(result.body, { message: 'Internal server error' })
})

test('error middleware forwards errors after response headers are sent', () => {
  const error = new Error('late database failure')
  const forwarded = []
  errorHandler(
    error,
    {},
    { headersSent: true },
    (nextError) => forwarded.push(nextError),
  )
  assert.deepEqual(forwarded, [error])
})

test('F-01 regression: PUT rejects MongoDB update operators and ignores unknown fields', async () => {
  const task = await createTask({
    title: `${testPrefix}_f01`,
    description: 'Preserve this description',
  })

  for (const body of [
    { $unset: { description: '' } },
    { $set: { title: 'hijacked' } },
    { 'nested.field': 'value' },
  ]) {
    const res = await fetch(`${baseUrl}/api/tasks/${task._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(res.status, 400)
  }

  const extraField = await fetch(`${baseUrl}/api/tasks/${task._id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isAdmin: true, description: 'Still safe' }),
  })
  assert.equal(extraField.status, 200)
  const updated = await extraField.json()
  assert.equal(updated.description, 'Still safe')
  assert.equal(Object.hasOwn(updated, 'isAdmin'), false)
})

test('F-02 regression: POST rejects client-supplied _id and ignores unknown fields', async () => {
  const customId = '607f1f77bcf86cd799439099'
  const rejected = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ _id: customId, title: `${testPrefix}_custom_id` }),
  })
  assert.equal(rejected.status, 400)
  assert.match((await rejected.json()).message, /_id/i)

  const created = await createTask({
    title: `${testPrefix}_f02_clean`,
    role: 'admin',
  })
  assert.notEqual(created._id, customId)
  assert.equal(Object.hasOwn(created, 'role'), false)
})

test('F-03 regression: repeated or non-string query parameters return 400 instead of 500', async () => {
  for (const qs of [
    'search=foo&search=bar',
    'status=Pending&status=Completed',
    'priority=Low&priority=High',
    'sort=dueDate&sort=createdAt',
  ]) {
    const res = await fetch(`${baseUrl}/api/tasks?${qs}`)
    assert.equal(res.status, 400, qs)
    const body = await res.json()
    assert.match(body.message, /invalid/i)
  }
})

test('F-04 regression: description enforces maximum length of 2000 characters', async () => {
  const valid = await createTask({
    title: `${testPrefix}_desc_2000`,
    description: 'd'.repeat(2000),
  })
  assert.equal(valid.description.length, 2000)

  const tooLong = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `${testPrefix}_desc_2001`,
      description: 'd'.repeat(2001),
    }),
  })
  assert.equal(tooLong.status, 400)
  assert.match((await tooLong.json()).message, /2000/)
})

test('F-05 regression: API hides X-Powered-By and sanitizes parser, date, and 404 errors', async () => {
  const health = await fetch(`${baseUrl}/api/health`)
  assert.equal(health.headers.get('x-powered-by'), null)

  const malformed = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"title":',
  })
  assert.equal(malformed.status, 400)
  assert.deepEqual(await malformed.json(), { message: 'Invalid JSON payload' })

  const badDate = await fetch(`${baseUrl}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: `${testPrefix}_bad_date_msg`, dueDate: 'not-a-date' }),
  })
  assert.equal(badDate.status, 400)
  assert.deepEqual(await badDate.json(), { message: 'Invalid due date' })

  const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist-secret-path`)
  assert.equal(notFoundRes.status, 404)
  assert.deepEqual(await notFoundRes.json(), { message: 'Route not found' })
})
