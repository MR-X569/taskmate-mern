import { Router } from 'express'
import { listReminders, runDueReminders } from '../controllers/reminder.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'

const router = Router()

router.use(requireAuth)
router.get('/', listReminders)
router.post('/process', runDueReminders)

export default router
