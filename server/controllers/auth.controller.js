import bcrypt from 'bcryptjs'
import { OAuth2Client } from 'google-auth-library'
import { User } from '../models/user.model.js'
import {
  clearAuthCookie,
  hasForbiddenKeys,
  isValidEmail,
  isValidMobileNumber,
  isValidTimezone,
  normalizeMobileNumber,
  setAuthCookie,
  signAuthToken,
  validatePasswordStrength,
} from '../utils/auth.utils.js'

const BCRYPT_ROUNDS = 10

export function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || ''
  return {
    enabled: Boolean(clientId),
    clientId,
  }
}

export async function getAuthConfig(_req, res) {
  const google = getGoogleConfig()
  res.status(200).json({
    googleEnabled: google.enabled,
    googleClientId: google.enabled ? google.clientId : null,
  })
}

export async function register(req, res, next) {
  try {
    if (hasForbiddenKeys(req.body)) {
      return res.status(400).json({ message: 'Invalid request body' })
    }

    const { fullName, email, mobileNumber, password, confirmPassword, timezone } = req.body

    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
      return res.status(400).json({ message: 'Full name must be between 2 and 100 characters' })
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' })
    }

    if (!isValidMobileNumber(mobileNumber)) {
      return res.status(400).json({ message: 'Please provide a valid mobile number (10 to 15 digits)' })
    }

    const passwordError = validatePasswordStrength(password)
    if (passwordError) {
      return res.status(400).json({ message: passwordError })
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      mobileNumber: normalizeMobileNumber(mobileNumber),
      passwordHash,
      authProvider: 'local',
      timezone: isValidTimezone(timezone) ? timezone.trim() : 'UTC',
    })

    const token = signAuthToken(user._id)
    setAuthCookie(res, token)

    res.status(201).json({
      user: user.toSafeJSON(),
      message: 'Account created successfully',
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }
    next(error)
  }
}

export async function login(req, res, next) {
  try {
    if (hasForbiddenKeys(req.body)) {
      return res.status(400).json({ message: 'Invalid request body' })
    }

    const { email, password } = req.body
    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const normalizedEmail = email.trim().toLowerCase()
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash')

    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash)
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const token = signAuthToken(user._id)
    setAuthCookie(res, token)

    res.status(200).json({
      user: user.toSafeJSON(),
      message: 'Signed in successfully',
    })
  } catch (error) {
    next(error)
  }
}

export async function googleAuth(req, res, next) {
  try {
    if (hasForbiddenKeys(req.body)) {
      return res.status(400).json({ message: 'Invalid request body' })
    }

    const { enabled, clientId } = getGoogleConfig()
    if (!enabled) {
      return res.status(503).json({
        message: 'Google Sign-In is not configured on this server. Set GOOGLE_CLIENT_ID in server/.env.',
      })
    }

    const { idToken } = req.body
    if (typeof idToken !== 'string' || !idToken.trim()) {
      return res.status(400).json({ message: 'Google ID token is required' })
    }

    const client = new OAuth2Client(clientId)
    let ticket
    try {
      ticket = await client.verifyIdToken({
        idToken: idToken.trim(),
        audience: clientId,
      })
    } catch {
      return res.status(401).json({ message: 'Invalid or expired Google ID token' })
    }

    const payload = ticket.getPayload()
    const validIssuers = ['accounts.google.com', 'https://accounts.google.com']
    if (
      !payload ||
      !payload.sub ||
      !payload.email ||
      !validIssuers.includes(payload.iss) ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({ message: 'Google account email could not be verified' })
    }

    const normalizedEmail = payload.email.trim().toLowerCase()
    let user = await User.findOne({ googleId: payload.sub }).select('+googleId')

    if (!user) {
      const existingByEmail = await User.findOne({ email: normalizedEmail }).select('+googleId')
      if (existingByEmail) {
        // Prevent account takeover through unsafe auto-linking of local password accounts
        return res.status(409).json({
          message:
            'An account with this email already exists using password sign-in. Please sign in with your email and password.',
        })
      }

      user = await User.create({
        fullName: (payload.name || normalizedEmail.split('@')[0]).slice(0, 100),
        email: normalizedEmail,
        mobileNumber: '',
        profilePicture: typeof payload.picture === 'string' ? payload.picture.slice(0, 500) : '',
        authProvider: 'google',
        googleId: payload.sub,
      })
    }

    const token = signAuthToken(user._id)
    setAuthCookie(res, token)

    res.status(200).json({
      user: user.toSafeJSON(),
      message: 'Signed in with Google successfully',
    })
  } catch (error) {
    next(error)
  }
}

export function logout(_req, res) {
  clearAuthCookie(res)
  res.status(200).json({ message: 'Signed out successfully' })
}

export function getMe(req, res) {
  res.status(200).json({ user: req.user.toSafeJSON() })
}
