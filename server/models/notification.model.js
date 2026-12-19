import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    type: {
      type: String,
      enum: ['task_reminder', 'system'],
      default: 'task_reminder',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    channel: {
      type: String,
      enum: ['in_app', 'sms'],
      default: 'in_app',
    },
    deliveryStatus: {
      type: String,
      enum: ['delivered', 'simulated', 'failed'],
      default: 'delivered',
    },
    provider: {
      type: String,
      default: 'in_app',
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

notificationSchema.index({ user: 1, createdAt: -1 })

export const Notification = mongoose.model('Notification', notificationSchema, 'notifications')
