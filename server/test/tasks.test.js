import assert from 'node:assert/strict'
import test from 'node:test'
import 'dotenv/config'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'taskmate-v2-isolated-test-secret-key-32-chars-min'

import app from '../app.js'
import { connectDatabase } from '../config/database.js'
import { migrateLegacyTaskStatuses } from '../migrations/migrateStatus.js'
import { errorHandler } from '../middleware/error.middleware.js'
import { Notification } from '../models/notification.model.js'
import { Reminder } from '../models/reminder.model.js'
import { Task } from '../models/task.model.js'
import { User } from '../models/user.model.js'
import { processDueReminders } from '../services/reminder.service.js'
import { AUTH_COOKIE_NAME, getJwtSecret } from '../utils/auth.utils.js'

const testPrefix = `__taskmate_v2_${process.pid}_${Date.now()}`
const testDatabaseName = `taskmate_v2_test_${process.pid}_${Date.now()}`
let server
let baseUrl

function extractCookie(response) {
  const raw = response.headers.get('set-cookie') || ''
  const match = raw.match(new RegExp(`(${AUTH_COOKIE_NAME}=[^;]+)`))
  return match ? match[1] : ''
}

async function api(path, { method = 'GET', body, rawBody, cookie = '', headers = {} } = {}) {
  const reqHeaders = { ...headers }
  if (cookie) reqHeaders.Cookie = cookie
  let payload
  if (rawBody !== undefined) {
    payload = rawBody
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json'
  } else if (body !== undefined) {
    payload = JSON.stringify(body)
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json'
  }
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: reqHeaders,
    body: payload,
  })
  const text = await response.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    json = null
  }
  return { response, status: response.status, text, json, cookie: extractCookie(response) }
}

async function registerUser(suffix, overrides = {}) {
  const res = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: `Test User ${suffix}`,
      email: `${testPrefix}_${suffix}@example.com`,
      password: 'Password123',
      confirmPassword: 'Password123',
      timezone: 'UTC',
      ...overrides,
    },
  })
  assert.equal(res.status, 201, res.text)
  assert.ok(res.cookie, 'Should set HttpOnly auth cookie')
  assert.equal(Object.hasOwn(res.json.user, 'passwordHash'), false)
  assert.equal(Object.hasOwn(res.json.user, 'mobileNumber'), false)
  return { user: res.json.user, cookie: res.cookie, email: `${testPrefix}_${suffix}@example.com` }
}

test.before(async () => {
  const dbUrl = new URL(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/taskmate')
  dbUrl.pathname = `/${testDatabaseName}`
  await connectDatabase(dbUrl.toString())
  if (mongoose.connection.name !== testDatabaseName) {
    throw new Error('Refusing to run tests against a non-test database')
  }
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

test.afterEach(async () => {
  await Promise.all([
    Notification.deleteMany({}),
    Reminder.deleteMany({}),
    Task.deleteMany({}),
    User.deleteMany({}),
  ])
})

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === testDatabaseName) {
    await mongoose.connection.dropDatabase()
  }
  await mongoose.disconnect()
})

test('health endpoint returns ok and hides X-Powered-By', async () => {
  const res = await api('/api/health')
  assert.equal(res.status, 200)
  assert.deepEqual(res.json, { status: 'ok', database: testDatabaseName })
  assert.equal(res.response.headers.get('x-powered-by'), null)
})

test('auth: registration validates fields, hashes password, rejects duplicates', async () => {
  const weak = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Weak Pw',
      email: 'weak@example.com',
      password: 'weak',
      confirmPassword: 'weak',
    },
  })
  assert.equal(weak.status, 400)

  const mismatch = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Mismatch Pw',
      email: 'mismatch@example.com',
      password: 'Password123',
      confirmPassword: 'Password124',
    },
  })
  assert.equal(mismatch.status, 400)

  const alice = await registerUser('alice')
  const stored = await User.findById(alice.user._id).select('+passwordHash')
  assert.notEqual(stored.passwordHash, 'Password123')
  assert.match(stored.passwordHash, /^\$2[ab]\$/)

  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Duplicate Alice',
      email: alice.email,
      password: 'Password123',
      confirmPassword: 'Password123',
    },
  })
  assert.equal(dup.status, 409)
})

test('auth: login, logout, /me, missing/invalid/expired JWT', async () => {
  const alice = await registerUser('loginuser')

  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: alice.email, password: 'WrongPassword1' },
  })
  assert.equal(badLogin.status, 401)

  const okLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: alice.email, password: 'Password123' },
  })
  assert.equal(okLogin.status, 200)
  assert.ok(okLogin.cookie)
  assert.match(okLogin.response.headers.get('set-cookie'), /HttpOnly/i)
  assert.match(okLogin.response.headers.get('set-cookie'), /SameSite=Lax/i)

  const me = await api('/api/auth/me', { cookie: okLogin.cookie })
  assert.equal(me.status, 200)
  assert.equal(me.json.user.email, alice.email)
  assert.equal(Object.hasOwn(me.json.user, 'passwordHash'), false)

  assert.equal((await api('/api/tasks')).status, 401)
  assert.equal((await api('/api/tasks/stats')).status, 401)
  assert.equal((await api('/api/profile')).status, 401)
  assert.equal((await api('/api/notifications')).status, 401)

  const invalidJwt = await api('/api/tasks', {
    headers: { Authorization: 'Bearer not.a.valid.jwt' },
  })
  assert.equal(invalidJwt.status, 401)

  const expiredToken = jwt.sign({ sub: String(alice.user._id) }, getJwtSecret(), {
    expiresIn: '-1s',
    issuer: 'taskmate-api',
    audience: 'taskmate-client',
  })
  const expiredRes = await api('/api/tasks', {
    headers: { Authorization: `Bearer ${expiredToken}` },
  })
  assert.equal(expiredRes.status, 401)
  assert.match(expiredRes.json.message, /expired/i)

  const out = await api('/api/auth/logout', { method: 'POST', cookie: okLogin.cookie })
  assert.equal(out.status, 200)
  assert.match(out.response.headers.get('set-cookie') || '', /Max-Age=0|Expires=Thu, 01 Jan 1970/i)
})

test('auth: Google OAuth config exposed safely and invalid tokens rejected', async () => {
  const prev = process.env.GOOGLE_CLIENT_ID
  try {
    delete process.env.GOOGLE_CLIENT_ID
    const disabledCfg = await api('/api/auth/config')
    assert.equal(disabledCfg.status, 200)
    assert.equal(disabledCfg.json.googleEnabled, false)
    assert.equal(
      (await api('/api/auth/google', { method: 'POST', body: { idToken: 'fake-token' } })).status,
      503,
    )

    process.env.GOOGLE_CLIENT_ID = '1234567890-test.apps.googleusercontent.com'
    const enabledCfg = await api('/api/auth/config')
    assert.equal(enabledCfg.status, 200)
    assert.equal(enabledCfg.json.googleEnabled, true)
    assert.equal(enabledCfg.json.googleClientId, '1234567890-test.apps.googleusercontent.com')

    const missingToken = await api('/api/auth/google', { method: 'POST', body: {} })
    assert.equal(missingToken.status, 400)

    const badToken = await api('/api/auth/google', {
      method: 'POST',
      body: { idToken: 'invalid.google.id.token' },
    })
    assert.equal(badToken.status, 401)
  } finally {
    if (prev !== undefined) process.env.GOOGLE_CLIENT_ID = prev
    else delete process.env.GOOGLE_CLIENT_ID
  }
})

test('task status simplification: only Pending/Completed allowed and legacy In Progress migrates', async () => {
  const { user, cookie } = await registerUser('status')

  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { title: 'Bad1', status: 'Completed' } })).status,
    400,
  )
  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { title: 'Bad2', status: 'In Progress' } })).status,
    400,
  )

  const created = await api('/api/tasks', {
    method: 'POST',
    cookie,
    body: { title: 'Starts Pending', category: 'Work', priority: 'High' },
  })
  assert.equal(created.status, 201)
  assert.equal(created.json.status, 'Pending')

  assert.equal(
    (await api(`/api/tasks/${created.json._id}`, { method: 'PUT', cookie, body: { status: 'In Progress' } })).status,
    400,
  )

  const completed = await api(`/api/tasks/${created.json._id}`, {
    method: 'PUT',
    cookie,
    body: { status: 'Completed' },
  })
  assert.equal(completed.status, 200)
  assert.equal(completed.json.status, 'Completed')
  assert.ok(completed.json.completedAt)

  const reopened = await api(`/api/tasks/${created.json._id}`, {
    method: 'PUT',
    cookie,
    body: { status: 'Pending' },
  })
  assert.equal(reopened.status, 200)
  assert.equal(reopened.json.status, 'Pending')
  assert.equal(reopened.json.completedAt, null)

  const legacy = await Task.collection.insertOne({
    user: new mongoose.Types.ObjectId(user._id),
    title: 'Legacy In Progress Task',
    status: 'In Progress',
    priority: 'Medium',
    category: 'Personal',
    dueDate: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
  const migrated = await migrateLegacyTaskStatuses()
  assert.equal(migrated.modifiedCount, 1)
  const after = await Task.findById(legacy.insertedId)
  assert.equal(after.status, 'Pending')
})

test('multi-user isolation: users cannot read, modify, delete, or count other users tasks', async () => {
  const userA = await registerUser('usera')
  const userB = await registerUser('userb')

  const taskA = await api('/api/tasks', {
    method: 'POST',
    cookie: userA.cookie,
    body: { title: 'Alice Secret Task', priority: 'High', category: 'Projects' },
  })
  assert.equal(taskA.status, 201)

  const spoof = await api('/api/tasks', {
    method: 'POST',
    cookie: userB.cookie,
    body: { title: 'Spoof Task', user: userA.user._id },
  })
  assert.equal(spoof.status, 400)

  assert.equal((await api('/api/tasks', { cookie: userB.cookie })).json.length, 0)
  assert.deepEqual((await api('/api/tasks/stats', { cookie: userB.cookie })).json, {
    total: 0,
    pending: 0,
    completed: 0,
    overdue: 0,
  })

  assert.equal((await api(`/api/tasks/${taskA.json._id}`, { cookie: userB.cookie })).status, 404)
  assert.equal(
    (await api(`/api/tasks/${taskA.json._id}`, { method: 'PUT', cookie: userB.cookie, body: { title: 'Hacked' } })).status,
    404,
  )
  assert.equal((await api(`/api/tasks/${taskA.json._id}`, { method: 'DELETE', cookie: userB.cookie })).status, 404)
  assert.equal((await api(`/api/tasks/${taskA.json._id}`, { cookie: userA.cookie })).status, 200)

  // Cross-user isolation for notifications, reminders, and profile
  const notifA = await Notification.create({
    user: userA.user._id,
    task: taskA.json._id,
    title: 'Alice Private Alert',
    message: 'Only Alice should see this',
  })
  const remA = await Reminder.create({
    user: userA.user._id,
    task: taskA.json._id,
    dueDateSnapshot: new Date('2030-01-01'),
    remindBeforeMinutes: 60,
    scheduledFor: new Date('2029-12-31'),
  })

  const listNotifB = await api('/api/notifications', { cookie: userB.cookie })
  assert.equal(listNotifB.json.notifications.length, 0)
  assert.equal(
    (await api(`/api/notifications/${notifA._id}/read`, { method: 'PATCH', cookie: userB.cookie })).status,
    404,
  )
  const listRemB = await api('/api/reminders', { cookie: userB.cookie })
  assert.equal(listRemB.json.reminders.length, 0)
  assert.ok(remA._id)

  const profileB = await api('/api/profile', { cookie: userB.cookie })
  assert.equal(profileB.json.user.email, userB.email)
})

test('search, filters (status, priority, category), sorting, and stats accuracy', async () => {
  const { cookie } = await registerUser('filters')
  await api('/api/tasks', {
    method: 'POST',
    cookie,
    body: { title: 'Study Calculus', description: 'Limits and derivatives', priority: 'High', category: 'Study', dueDate: '2020-01-01' },
  })
  const proj = await api('/api/tasks', {
    method: 'POST',
    cookie,
    body: { title: 'Build TaskMate', description: 'MERN full stack', priority: 'Low', category: 'Projects', dueDate: '2030-05-01' },
  })
  await api(`/api/tasks/${proj.json._id}`, { method: 'PUT', cookie, body: { status: 'Completed' } })

  assert.equal((await api('/api/tasks?search=LIMITS', { cookie })).json.length, 1)
  assert.equal((await api('/api/tasks?category=Projects', { cookie })).json.length, 1)
  assert.equal((await api('/api/tasks?status=Pending', { cookie })).json.length, 1)
  assert.deepEqual((await api('/api/tasks/stats', { cookie })).json, {
    total: 2,
    pending: 1,
    completed: 1,
    overdue: 1,
  })
  assert.equal((await api('/api/tasks?category=Unknown', { cookie })).status, 400)
  assert.equal((await api('/api/tasks?search=a&search=b', { cookie })).status, 400)
  // SEC-01: reject unknown / bracketed operator query keys
  assert.equal((await api('/api/tasks?status[$ne]=Pending', { cookie })).status, 400)
  assert.equal((await api('/api/tasks?foo=bar', { cookie })).status, 400)
})

test('profile update and password change work securely', async () => {
  const alice = await registerUser('profile')

  const updated = await api('/api/profile', {
    method: 'PUT',
    cookie: alice.cookie,
    body: {
      fullName: 'Alice Updated',
      timezone: 'Asia/Kolkata',
      remindersEnabled: true,
      reminderMinutesBefore: 30,
    },
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.user.fullName, 'Alice Updated')
  assert.equal(updated.json.user.timezone, 'Asia/Kolkata')
  assert.equal(updated.json.user.remindersEnabled, true)

  assert.equal(
    (await api('/api/profile/password', {
      method: 'PUT',
      cookie: alice.cookie,
      body: { currentPassword: 'Wrong', newPassword: 'NewPassword1', confirmNewPassword: 'NewPassword1' },
    })).status,
    401,
  )
  assert.equal(
    (await api('/api/profile/password', {
      method: 'PUT',
      cookie: alice.cookie,
      body: { currentPassword: 'Password123', newPassword: 'NewPassword1', confirmNewPassword: 'NewPassword1' },
    })).status,
    200,
  )
  assert.equal(
    (await api('/api/auth/login', { method: 'POST', body: { email: alice.email, password: 'Password123' } })).status,
    401,
  )
  assert.equal(
    (await api('/api/auth/login', { method: 'POST', body: { email: alice.email, password: 'NewPassword1' } })).status,
    200,
  )
})

test('in-app reminders prevent duplicates, skip completed tasks, and record notification history', async () => {
  const alice = await registerUser('rem')
  await api('/api/profile', {
    method: 'PUT',
    cookie: alice.cookie,
    body: { remindersEnabled: true, reminderMinutesBefore: 60 },
  })

  const dueSoon = new Date(Date.now() + 30 * 60 * 1000).toISOString()
  const taskRes = await api('/api/tasks', {
    method: 'POST',
    cookie: alice.cookie,
    body: { title: 'Due Soon Task', dueDate: dueSoon, priority: 'High' },
  })
  assert.equal(taskRes.status, 201)

  await api(`/api/tasks/${taskRes.json._id}`, {
    method: 'PUT',
    cookie: alice.cookie,
    body: { description: 'Updated note' },
  })
  assert.equal(await Reminder.countDocuments({ user: alice.user._id, task: taskRes.json._id }), 1)

  const summary = await processDueReminders({ userId: alice.user._id })
  assert.equal(summary.sent, 1)

  const notifList = await api('/api/notifications', { cookie: alice.cookie })
  assert.equal(notifList.status, 200)
  assert.equal(notifList.json.unreadCount, 1)
  assert.equal(Object.hasOwn(notifList.json.notifications[0], 'channel'), false)
  assert.equal(Object.hasOwn(notifList.json.notifications[0], 'provider'), false)

  const readRes = await api(`/api/notifications/${notifList.json.notifications[0]._id}/read`, {
    method: 'PATCH',
    cookie: alice.cookie,
  })
  assert.equal(readRes.status, 200)
  assert.equal(readRes.json.notification.read, true)

  const futureTask = await api('/api/tasks', {
    method: 'POST',
    cookie: alice.cookie,
    body: { title: 'Future Task', dueDate: new Date(Date.now() + 48 * 3600 * 1000).toISOString() },
  })
  assert.equal(await Reminder.countDocuments({ task: futureTask.json._id, status: 'pending' }), 1)
  await api(`/api/tasks/${futureTask.json._id}`, {
    method: 'PUT',
    cookie: alice.cookie,
    body: { status: 'Completed' },
  })
  assert.equal(await Reminder.countDocuments({ task: futureTask.json._id, status: 'pending' }), 0)
})

test('security regressions: operators, _id, description maxlength, sanitized errors', async () => {
  const { cookie } = await registerUser('sec')
  const task = await api('/api/tasks', {
    method: 'POST',
    cookie,
    body: { title: 'Base Task', description: 'Keep me' },
  })

  assert.equal(
    (await api(`/api/tasks/${task.json._id}`, { method: 'PUT', cookie, body: { $unset: { description: '' } } })).status,
    400,
  )
  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { _id: '607f1f77bcf86cd799439099', title: 'Bad' } })).status,
    400,
  )
  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { title: 'Too long', description: 'x'.repeat(2001) } })).status,
    400,
  )
  assert.deepEqual((await api('/api/tasks', { method: 'POST', cookie, rawBody: '{"title":' })).json, {
    message: 'Invalid JSON payload',
  })
  assert.deepEqual(
    (await api('/api/tasks', { method: 'POST', cookie, body: { title: 'BadDate', dueDate: 'nope' } })).json,
    { message: 'Invalid due date' },
  )
  assert.deepEqual((await api('/api/nope')).json, { message: 'Route not found' })

  const result = {}
  errorHandler(
    new Error('secret db string'),
    {},
    {
      headersSent: false,
      status(s) {
        result.status = s
        return this
      },
      json(b) {
        result.body = b
        return this
      },
    },
    () => {},
  )
  assert.equal(result.status, 500)
  assert.deepEqual(result.body, { message: 'Internal server error' })
})
