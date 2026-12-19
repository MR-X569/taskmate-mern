import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { getAuthConfig, getMe, googleAuth, login, logout, register } from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many authentication attempts. Please try again later.' },
})

router.get('/config', getAuthConfig)
router.post('/register', authRateLimiter, register)
router.post('/login', authRateLimiter, login)
router.post('/google', authRateLimiter, googleAuth)
router.post('/logout', logout)
router.get('/me', requireAuth, getMe)

export default router
