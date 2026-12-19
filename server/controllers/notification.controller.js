import mongoose from 'mongoose'
import { Notification } from '../models/notification.model.js'

export async function listNotifications(req, res, next) {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(100)
        .populate('task', 'title status dueDate priority'),
      Notification.countDocuments({ user: req.user._id, read: false }),
    ])

    res.status(200).json({ notifications, unreadCount })
  } catch (error) {
    next(error)
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid notification ID' })
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { read: true, readAt: new Date() } },
      { returnDocument: 'after' },
    )

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    res.status(200).json({ notification })
  } catch (error) {
    next(error)
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { user: req.user._id, read: false },
      { $set: { read: true, readAt: new Date() } },
    )
    res.status(200).json({ message: 'All notifications marked as read' })
  } catch (error) {
    next(error)
  }
}
