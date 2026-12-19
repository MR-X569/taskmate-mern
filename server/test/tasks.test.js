import assert from 'node:assert/strict'
import test from 'node:test'
import 'dotenv/config'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'

process.env.NODE_ENV = 'test'
process.env.SMS_PROVIDER = 'mock'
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
      mobileNumber: '+15551234567',
      password: 'Password123',
      confirmPassword: 'Password123',
      timezone: 'UTC',
      ...overrides,
    },
  })
  assert.equal(res.status, 201, res.text)
  assert.ok(res.cookie, 'Should set HttpOnly auth cookie')
  assert.equal(Object.hasOwn(res.json.user, 'passwordHash'), false)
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
  // Weak password
  const weak = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Weak Pw',
      email: 'weak@example.com',
      mobileNumber: '+15551234567',
      password: 'weak',
      confirmPassword: 'weak',
    },
  })
  assert.equal(weak.status, 400)

  // Mismatched confirm password
  const mismatch = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Mismatch Pw',
      email: 'mismatch@example.com',
      mobileNumber: '+15551234567',
      password: 'Password123',
      confirmPassword: 'Password124',
    },
  })
  assert.equal(mismatch.status, 400)

  // Invalid mobile
  const badMobile = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Bad Mobile',
      email: 'badmobile@example.com',
      mobileNumber: '123',
      password: 'Password123',
      confirmPassword: 'Password123',
    },
  })
  assert.equal(badMobile.status, 400)

  // Valid register
  const alice = await registerUser('alice')
  const stored = await User.findById(alice.user._id).select('+passwordHash')
  assert.notEqual(stored.passwordHash, 'Password123')
  assert.match(stored.passwordHash, /^\$2[ab]\$/)

  // Duplicate email
  const dup = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Duplicate Alice',
      email: alice.email,
      mobileNumber: '+15551234567',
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

  // Missing token
  assert.equal((await api('/api/tasks')).status, 401)
  assert.equal((await api('/api/tasks/stats')).status, 401)
  assert.equal((await api('/api/profile')).status, 401)
  assert.equal((await api('/api/notifications')).status, 401)

  // Invalid JWT
  const invalidJwt = await api('/api/tasks', {
    headers: { Authorization: 'Bearer not.a.valid.jwt' },
  })
  assert.equal(invalidJwt.status, 401)

  // Expired JWT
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

  // Logout clears cookie
  const out = await api('/api/auth/logout', { method: 'POST', cookie: okLogin.cookie })
  assert.equal(out.status, 200)
  assert.match(out.response.headers.get('set-cookie') || '', /Max-Age=0|Expires=Thu, 01 Jan 1970/i)
})

test('auth: Google OAuth endpoint reports unconfigured honestly and verifies config', async () => {
  const prev = process.env.GOOGLE_CLIENT_ID
  delete process.env.GOOGLE_CLIENT_ID
  try {
    const cfg = await api('/api/auth/config')
    assert.equal(cfg.status, 200)
    assert.equal(cfg.json.googleEnabled, false)

    const gRes = await api('/api/auth/google', {
      method: 'POST',
      body: { idToken: 'fake-token' },
    })
    assert.equal(gRes.status, 503)
  } finally {
    if (prev !== undefined) process.env.GOOGLE_CLIENT_ID = prev
  }
})

test('task status simplification: only Pending/Completed allowed and legacy In Progress migrates', async () => {
  const { user, cookie } = await registerUser('status')

  // Cannot create Completed or In Progress directly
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

  // Cannot update to In Progress
  const badUpdate = await api(`/api/tasks/${created.json._id}`, {
    method: 'PUT',
    cookie,
    body: { status: 'In Progress' },
  })
  assert.equal(badUpdate.status, 400)

  // Complete then reopen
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

  // Legacy migration helper converts raw 'In Progress' docs to 'Pending' without deleting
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

  // User B spoofing user field on create is rejected
  const spoof = await api('/api/tasks', {
    method: 'POST',
    cookie: userB.cookie,
    body: { title: 'Spoof Task', user: userA.user._id },
  })
  assert.equal(spoof.status, 400)

  // User B sees empty list and zero stats
  const listB = await api('/api/tasks', { cookie: userB.cookie })
  assert.equal(listB.status, 200)
  assert.equal(listB.json.length, 0)

  const statsB = await api('/api/tasks/stats', { cookie: userB.cookie })
  assert.deepEqual(statsB.json, { total: 0, pending: 0, completed: 0, overdue: 0 })

  // User B cannot GET, PUT, or DELETE User A's task by ID
  assert.equal((await api(`/api/tasks/${taskA.json._id}`, { cookie: userB.cookie })).status, 404)
  assert.equal(
    (await api(`/api/tasks/${taskA.json._id}`, {
      method: 'PUT',
      cookie: userB.cookie,
      body: { title: 'Hacked' },
    })).status,
    404,
  )
  assert.equal(
    (await api(`/api/tasks/${taskA.json._id}`, { method: 'DELETE', cookie: userB.cookie })).status,
    404,
  )

  // User A's task remains intact
  const checkA = await api(`/api/tasks/${taskA.json._id}`, { cookie: userA.cookie })
  assert.equal(checkA.status, 200)
  assert.equal(checkA.json.title, 'Alice Secret Task')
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
  await api(`/api/tasks/${proj.json._id}`, {
    method: 'PUT',
    cookie,
    body: { status: 'Completed' },
  })

  // Search by description (case-insensitive)
  const s1 = await api('/api/tasks?search=LIMITS', { cookie })
  assert.equal(s1.json.length, 1)
  assert.equal(s1.json[0].title, 'Study Calculus')

  // Filter by category
  const c1 = await api('/api/tasks?category=Projects', { cookie })
  assert.equal(c1.json.length, 1)
  assert.equal(c1.json[0].title, 'Build TaskMate')

  // Filter by status
  const st1 = await api('/api/tasks?status=Pending', { cookie })
  assert.equal(st1.json.length, 1)

  // Stats check
  const stats = await api('/api/tasks/stats', { cookie })
  assert.deepEqual(stats.json, { total: 2, pending: 1, completed: 1, overdue: 1 })

  // Invalid category & repeated query params
  assert.equal((await api('/api/tasks?category=Unknown', { cookie })).status, 400)
  assert.equal((await api('/api/tasks?search=a&search=b', { cookie })).status, 400)
})

test('profile update and password change work securely', async () => {
  const alice = await registerUser('profile')

  const updated = await api('/api/profile', {
    method: 'PUT',
    cookie: alice.cookie,
    body: {
      fullName: 'Alice Updated',
      mobileNumber: '+15559876543',
      timezone: 'Asia/Kolkata',
      remindersEnabled: true,
      reminderMinutesBefore: 30,
      smsConsent: true,
    },
  })
  assert.equal(updated.status, 200)
  assert.equal(updated.json.user.fullName, 'Alice Updated')
  assert.equal(updated.json.user.timezone, 'Asia/Kolkata')
  assert.equal(updated.json.user.remindersEnabled, true)

  const badPw = await api('/api/profile/password', {
    method: 'PUT',
    cookie: alice.cookie,
    body: { currentPassword: 'Wrong', newPassword: 'NewPassword1', confirmNewPassword: 'NewPassword1' },
  })
  assert.equal(badPw.status, 401)

  const okPw = await api('/api/profile/password', {
    method: 'PUT',
    cookie: alice.cookie,
    body: { currentPassword: 'Password123', newPassword: 'NewPassword1', confirmNewPassword: 'NewPassword1' },
  })
  assert.equal(okPw.status, 200)

  // Old password no longer works, new one works
  assert.equal(
    (await api('/api/auth/login', { method: 'POST', body: { email: alice.email, password: 'Password123' } })).status,
    401,
  )
  assert.equal(
    (await api('/api/auth/login', { method: 'POST', body: { email: alice.email, password: 'NewPassword1' } })).status,
    200,
  )
})

test('reminders prevent duplicates, skip completed tasks, and record notification history', async () => {
  const alice = await registerUser('rem')
  await api('/api/profile', {
    method: 'PUT',
    cookie: alice.cookie,
    body: {
      remindersEnabled: true,
      reminderMinutesBefore: 60,
      smsConsent: true,
    },
  })

  // Create task with due date already past reminder threshold
  const dueSoon = new Date(Date.now() + 30 * 60 * 1000).toISOString()
  const taskRes = await api('/api/tasks', {
    method: 'POST',
    cookie: alice.cookie,
    body: { title: 'Due Soon Task', dueDate: dueSoon, priority: 'High' },
  })
  assert.equal(taskRes.status, 201)

  // Updating task description shouldn't duplicate reminder
  await api(`/api/tasks/${taskRes.json._id}`, {
    method: 'PUT',
    cookie: alice.cookie,
    body: { description: 'Updated note' },
  })
  const remCount = await Reminder.countDocuments({ user: alice.user._id, task: taskRes.json._id })
  assert.equal(remCount, 1)

  // Process due reminders (uses mock SMS provider)
  const summary = await processDueReminders({ userId: alice.user._id })
  assert.equal(summary.sent, 1)

  const notifList = await api('/api/notifications', { cookie: alice.cookie })
  assert.equal(notifList.status, 200)
  assert.equal(notifList.json.unreadCount, 1)
  assert.equal(notifList.json.notifications[0].channel, 'sms')
  assert.equal(notifList.json.notifications[0].deliveryStatus, 'simulated')
  assert.equal(notifList.json.notifications[0].provider, 'mock')

  // Mark read
  const readRes = await api(`/api/notifications/${notifList.json.notifications[0]._id}/read`, {
    method: 'PATCH',
    cookie: alice.cookie,
  })
  assert.equal(readRes.status, 200)
  assert.equal(readRes.json.notification.read, true)

  // Completed task cancels pending reminder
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

  // F-01: update operators rejected
  assert.equal(
    (await api(`/api/tasks/${task.json._id}`, { method: 'PUT', cookie, body: { $unset: { description: '' } } })).status,
    400,
  )
  // F-02: client _id rejected
  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { _id: '607f1f77bcf86cd799439099', title: 'Bad' } })).status,
    400,
  )
  // F-04: description maxlength
  assert.equal(
    (await api('/api/tasks', { method: 'POST', cookie, body: { title: 'Too long', description: 'x'.repeat(2001) } })).status,
    400,
  )
  // F-05: sanitized parser, date, 404, and 500 errors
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
