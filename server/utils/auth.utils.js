import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'

export const AUTH_COOKIE_NAME = 'taskmate_token'

// In development/test without JWT_SECRET configured, use a deterministic runtime secret
// (never hardcoded in production — production MUST supply JWT_SECRET).
let cachedDevSecret = null

export function getJwtSecret() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return process.env.JWT_SECRET.trim()
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured with at least 16 characters in production')
  }
  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(48).toString('hex')
  }
  return cachedDevSecret
}

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    issuer: 'taskmate-api',
    audience: 'taskmate-client',
  })
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    issuer: 'taskmate-api',
    audience: 'taskmate-client',
  })
}

export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  }
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions())
}

export function clearAuthCookie(res) {
  const isProd = process.env.NODE_ENV === 'production'
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  })
}

export function isValidEmail(email) {
  if (typeof email !== 'string') return false
  const trimmed = email.trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 160
}

export function isValidMobileNumber(mobile) {
  if (typeof mobile !== 'string') return false
  const cleaned = mobile.trim()
  // Allows international format (+ followed by 8-15 digits) or 10-15 digits with optional spaces/dashes
  const digitsOnly = cleaned.replace(/[\s()-]/g, '')
  return /^\+?[0-9]{10,15}$/.test(digitsOnly)
}

export function normalizeMobileNumber(mobile) {
  return String(mobile).trim().replace(/[\s()-]/g, '')
}

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return 'Password is required'
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long'
  }
  if (password.length > 128) {
    return 'Password cannot exceed 128 characters'
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter'
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter'
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number'
  }
  return null
}

export function isValidTimezone(tz) {
  if (typeof tz !== 'string' || !tz.trim()) return false
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz.trim() })
    return true
  } catch {
    return false
  }
}

export function hasForbiddenKeys(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return true
  return Object.keys(obj).some((key) => key.startsWith('$') || key.includes('.'))
}
