import { Notification } from '../models/notification.model.js'
import { Reminder } from '../models/reminder.model.js'
import { Task } from '../models/task.model.js'
import { User } from '../models/user.model.js'
import { sendSms } from './sms.service.js'

function formatDueInTimezone(date, timezone = 'UTC') {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: timezone || 'UTC',
    }).format(new Date(date))
  } catch {
    return new Date(date).toISOString().slice(0, 10)
  }
}

export async function cancelPendingRemindersForTask(taskId, userId) {
  await Reminder.updateMany(
    { task: taskId, user: userId, status: 'pending' },
    { $set: { status: 'cancelled' } },
  )
}

/**
 * Ensures a single pending reminder exists for a task when the user has reminders enabled
 * and the task is Pending with a due date. Prevents duplicate reminders via unique index.
 */
export async function syncTaskReminder(task, user) {
  if (!task || !user) return null

  if (!user.remindersEnabled || task.status === 'Completed' || !task.dueDate) {
    await cancelPendingRemindersForTask(task._id, user._id)
    return null
  }

  const remindBeforeMinutes = user.reminderMinutesBefore || 60
  const dueDateSnapshot = new Date(task.dueDate)
  const scheduledFor = new Date(dueDateSnapshot.getTime() - remindBeforeMinutes * 60 * 1000)
  const channel = user.smsConsent && user.mobileNumber ? 'sms' : 'in_app'

  // Cancel any stale pending reminders for older due dates / timings
  await Reminder.updateMany(
    {
      task: task._id,
      user: user._id,
      status: 'pending',
      $or: [
        { dueDateSnapshot: { $ne: dueDateSnapshot } },
        { remindBeforeMinutes: { $ne: remindBeforeMinutes } },
      ],
    },
    { $set: { status: 'cancelled' } },
  )

  try {
    const reminder = await Reminder.findOneAndUpdate(
      {
        user: user._id,
        task: task._id,
        dueDateSnapshot,
        remindBeforeMinutes,
      },
      {
        $setOnInsert: {
          scheduledFor,
          channel,
          status: 'pending',
        },
      },
      { upsert: true, returnDocument: 'after' },
    )
    return reminder
  } catch (error) {
    if (error.code === 11000) {
      return Reminder.findOne({
        user: user._id,
        task: task._id,
        dueDateSnapshot,
        remindBeforeMinutes,
      })
    }
    throw error
  }
}

export async function syncAllRemindersForUser(user) {
  if (!user.remindersEnabled) {
    await Reminder.updateMany(
      { user: user._id, status: 'pending' },
      { $set: { status: 'cancelled' } },
    )
    return 0
  }

  const tasks = await Task.find({
    user: user._id,
    status: 'Pending',
    dueDate: { $ne: null },
  })

  for (const task of tasks) {
    await syncTaskReminder(task, user)
  }
  return tasks.length
}

/**
 * Processes due pending reminders, creating notification history records
 * and optionally sending SMS via the configured provider.
 */
export async function processDueReminders(options = {}) {
  const { now = new Date(), userId = null } = options
  const query = { status: 'pending', scheduledFor: { $lte: now } }
  if (userId) query.user = userId

  const dueReminders = await Reminder.find(query).limit(100)
  const summary = { checked: dueReminders.length, sent: 0, cancelled: 0, failed: 0 }

  for (const reminder of dueReminders) {
    const [task, user] = await Promise.all([
      Task.findById(reminder.task),
      User.findById(reminder.user),
    ])

    if (!task || !user || task.status === 'Completed' || !user.remindersEnabled) {
      reminder.status = 'cancelled'
      await reminder.save()
      summary.cancelled += 1
      continue
    }

    const dueLabel = formatDueInTimezone(task.dueDate, user.timezone)
    const message = `Reminder: "${task.title}" (${task.priority} priority) is due on ${dueLabel}.`
    let channel = 'in_app'
    let deliveryStatus = 'delivered'
    let provider = 'in_app'
    let errorMessage = ''

    if (user.smsConsent && user.mobileNumber) {
      channel = 'sms'
      const smsResult = await sendSms({ to: user.mobileNumber, body: message })
      deliveryStatus = smsResult.deliveryStatus
      provider = smsResult.provider
      errorMessage = smsResult.errorMessage
    }

    await Notification.create({
      user: user._id,
      task: task._id,
      type: 'task_reminder',
      title: `Upcoming task: ${task.title}`,
      message,
      channel,
      deliveryStatus,
      provider,
    })

    reminder.channel = channel
    reminder.provider = provider
    reminder.errorMessage = errorMessage
    reminder.sentAt = new Date()
    reminder.status = deliveryStatus === 'failed' ? 'failed' : 'sent'
    await reminder.save()

    if (reminder.status === 'failed') {
      summary.failed += 1
    } else {
      summary.sent += 1
    }
  }

  return summary
}

let schedulerTimer = null

export function startReminderScheduler() {
  if (schedulerTimer) return
  const intervalMs = Math.max(15000, Number(process.env.REMINDER_POLL_INTERVAL_MS) || 60000)
  schedulerTimer = setInterval(() => {
    processDueReminders().catch((err) => {
      console.error('Reminder scheduler error:', err.message)
    })
  }, intervalMs)
  if (schedulerTimer.unref) schedulerTimer.unref()
}

export function stopReminderScheduler() {
  if (schedulerTimer) {
    clearInterval(schedulerTimer)
    schedulerTimer = null
  }
}
