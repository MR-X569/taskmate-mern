import mongoose from 'mongoose'
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES, Task } from '../models/task.model.js'
import { cancelPendingRemindersForTask, syncTaskReminder } from '../services/reminder.service.js'

const ALLOWED_CREATE_FIELDS = ['title', 'description', 'priority', 'category', 'dueDate']
const ALLOWED_UPDATE_FIELDS = ['title', 'description', 'priority', 'status', 'category', 'dueDate']

function invalidId(res) {
  return res.status(400).json({ message: 'Invalid task ID' })
}

function buildTaskPayload(body, allowedFields, { rejectId = false, rejectStatusOnCreate = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid request body' }
  }

  for (const key of Object.keys(body)) {
    if (key.startsWith('$') || key.includes('.')) {
      return { error: 'Invalid field name' }
    }
    if (rejectId && key === '_id') {
      return { error: 'Client-supplied _id is not allowed' }
    }
    if (key === 'user') {
      return { error: 'Task owner cannot be specified by the client' }
    }
    if (rejectStatusOnCreate && key === 'status' && body.status !== undefined && body.status !== 'Pending') {
      return { error: 'New tasks must start with Pending status' }
    }
  }

  const payload = {}
  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      payload[field] = body[field]
    }
  }
  return { payload }
}

export async function createTask(req, res, next) {
  try {
    const { payload, error } = buildTaskPayload(req.body, ALLOWED_CREATE_FIELDS, {
      rejectId: true,
      rejectStatusOnCreate: true,
    })
    if (error) return res.status(400).json({ message: error })

    const task = await Task.create({
      ...payload,
      status: 'Pending',
      completedAt: null,
      user: req.user._id,
    })

    await syncTaskReminder(task, req.user)
    res.status(201).json(task)
  } catch (error) {
    next(error)
  }
}

const ALLOWED_QUERY_PARAMS = new Set(['search', 'status', 'priority', 'category', 'sort'])

export async function getTasks(req, res, next) {
  try {
    for (const key of Object.keys(req.query)) {
      if (!ALLOWED_QUERY_PARAMS.has(key)) {
        return res.status(400).json({ message: `Invalid query parameter: ${key}` })
      }
    }

    const { search, status, priority, category, sort } = req.query
    for (const [key, value] of [
      ['search', search],
      ['status', status],
      ['priority', priority],
      ['category', category],
      ['sort', sort],
    ]) {
      if (value !== undefined && typeof value !== 'string') {
        return res.status(400).json({ message: `Invalid ${key} parameter` })
      }
    }

    const filter = { user: req.user._id }

    if (status) {
      if (!TASK_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter' })
      }
      filter.status = status
    }

    if (priority) {
      if (!TASK_PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority filter' })
      }
      filter.priority = priority
    }

    if (category) {
      if (!TASK_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Invalid category filter' })
      }
      filter.category = category
    }

    if (search?.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.$or = [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } },
        { category: { $regex: escapedSearch, $options: 'i' } },
      ]
    }

    const sortOptions = {
      createdAt: { createdAt: -1 },
      dueDate: { dueDate: 1, createdAt: -1 },
      'dueDate:asc': { dueDate: 1, createdAt: -1 },
      'dueDate:desc': { dueDate: -1, createdAt: -1 },
    }

    if (sort && !Object.hasOwn(sortOptions, sort)) {
      return res.status(400).json({
        message: 'Sort must be createdAt, dueDate, dueDate:asc, or dueDate:desc',
      })
    }

    const tasks = await Task.find(filter).sort(sortOptions[sort] || sortOptions.createdAt)
    res.status(200).json(tasks)
  } catch (error) {
    next(error)
  }
}

export async function getTaskById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id })
    if (!task) return res.status(404).json({ message: 'Task not found' })
    res.status(200).json(task)
  } catch (error) {
    next(error)
  }
}

export async function updateTask(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const { payload, error } = buildTaskPayload(req.body, ALLOWED_UPDATE_FIELDS)
    if (error) return res.status(400).json({ message: error })

    if (payload.status === 'Completed') {
      payload.completedAt = new Date()
    } else if (payload.status === 'Pending') {
      payload.completedAt = null
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: payload },
      { returnDocument: 'after', runValidators: true },
    )
    if (!task) return res.status(404).json({ message: 'Task not found' })

    await syncTaskReminder(task, req.user)
    res.status(200).json(task)
  } catch (error) {
    next(error)
  }
}

export async function deleteTask(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id })
    if (!task) return res.status(404).json({ message: 'Task not found' })

    await cancelPendingRemindersForTask(task._id, req.user._id)
    res.status(200).json({ message: 'Task deleted successfully' })
  } catch (error) {
    next(error)
  }
}
