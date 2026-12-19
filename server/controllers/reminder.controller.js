import { Reminder } from '../models/reminder.model.js'
import { processDueReminders } from '../services/reminder.service.js'
import { getSmsConfigStatus } from '../services/sms.service.js'

export async function listReminders(req, res, next) {
  try {
    const reminders = await Reminder.find({ user: req.user._id })
      .sort({ scheduledFor: 1 })
      .limit(100)
      .populate('task', 'title status dueDate priority')

    res.status(200).json({
      reminders,
      smsConfig: getSmsConfigStatus(),
    })
  } catch (error) {
    next(error)
  }
}

export async function runDueReminders(req, res, next) {
  try {
    const summary = await processDueReminders({ userId: req.user._id })
    res.status(200).json({
      summary,
      smsConfig: getSmsConfigStatus(),
    })
  } catch (error) {
    next(error)
  }
}
