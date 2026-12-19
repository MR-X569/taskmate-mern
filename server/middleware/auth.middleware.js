import { User } from '../models/user.model.js'
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/auth.utils.js'

export async function requireAuth(req, res, next) {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME]

    // Allow Bearer header for automated API / Postman clients if no cookie is present
    if (!token && typeof req.headers.authorization === 'string') {
      const match = req.headers.authorization.match(/^Bearer\s+(.+)$/i)
      if (match) token = match[1].trim()
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' })
    }

    let payload
    try {
      payload = verifyAuthToken(token)
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Session expired. Please sign in again.' })
      }
      return res.status(401).json({ message: 'Invalid authentication token' })
    }

    if (!payload?.sub) {
      return res.status(401).json({ message: 'Invalid authentication token' })
    }

    const user = await User.findById(payload.sub)
    if (!user) {
      return res.status(401).json({ message: 'User account not found' })
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}
