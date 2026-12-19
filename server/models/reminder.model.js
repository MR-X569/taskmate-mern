import mongoose from 'mongoose'

const reminderSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    dueDateSnapshot: {
      type: Date,
      required: true,
    },
    remindBeforeMinutes: {
      type: Number,
      required: true,
      enum: [15, 30, 60, 180, 1440],
    },
    scheduledFor: {
      type: Date,
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ['in_app', 'sms'],
      default: 'in_app',
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'cancelled', 'failed'],
      default: 'pending',
      index: true,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    provider: {
      type: String,
      default: '',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  { timestamps: true },
)

// Prevent duplicate reminders for the same task, timing, and due date
reminderSchema.index(
  { user: 1, task: 1, dueDateSnapshot: 1, remindBeforeMinutes: 1 },
  { unique: true },
)

export const Reminder = mongoose.model('Reminder', reminderSchema, 'reminders')
