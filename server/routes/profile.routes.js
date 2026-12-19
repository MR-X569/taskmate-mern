import { Router } from 'express'
import { changePassword, getProfile, updateProfile } from '../controllers/profile.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)
router.get('/', getProfile)
router.put('/', updateProfile)
router.put('/password', changePassword)

export default router
