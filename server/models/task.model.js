import mongoose from 'mongoose'

export const TASK_PRIORITIES = ['Low', 'Medium', 'High']
export const TASK_STATUSES = ['Pending', 'Completed']
export const TASK_CATEGORIES = ['Study', 'Work', 'Personal', 'Projects']

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task owner is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Priority must be Low, Medium, or High',
      },
      default: 'Medium',
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be Pending or Completed',
      },
      default: 'Pending',
      required: true,
    },
    category: {
      type: String,
      enum: {
        values: TASK_CATEGORIES,
        message: 'Category must be Study, Work, Personal, or Projects',
      },
      default: 'Personal',
      required: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
)

taskSchema.index({ user: 1, status: 1, dueDate: 1 })
taskSchema.index({ user: 1, createdAt: -1 })

export const Task = mongoose.model('Task', taskSchema, 'tasks')
