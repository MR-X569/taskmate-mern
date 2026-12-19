import mongoose from 'mongoose'
import { Task } from '../models/task.model.js'

const ALLOWED_TASK_FIELDS = ['title', 'description', 'priority', 'status', 'category', 'dueDate']

function invalidId(res) {
  return res.status(400).json({ message: 'Invalid task ID' })
}

function buildTaskPayload(body, { rejectId = false } = {}) {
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
  }

  const payload = {}
  for (const field of ALLOWED_TASK_FIELDS) {
    if (Object.hasOwn(body, field)) {
      payload[field] = body[field]
    }
  }
  return { payload }
}

export async function createTask(req, res, next) {
  try {
    const { payload, error } = buildTaskPayload(req.body, { rejectId: true })
    if (error) return res.status(400).json({ message: error })

    const task = await Task.create(payload)
    res.status(201).json(task)
  } catch (error) {
    next(error)
  }
}

export async function getTasks(req, res, next) {
  try {
    const { search, status, priority, sort } = req.query
    for (const [key, value] of [
      ['search', search],
      ['status', status],
      ['priority', priority],
      ['sort', sort],
    ]) {
      if (value !== undefined && typeof value !== 'string') {
        return res.status(400).json({ message: `Invalid ${key} parameter` })
      }
    }

    const filter = {}

    if (status) {
      if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter' })
      }
      filter.status = status
    }
    if (priority) {
      if (!['Low', 'Medium', 'High'].includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority filter' })
      }
      filter.priority = priority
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
      dueDate: { dueDate: 1, createdAt: -1 },
      'dueDate:asc': { dueDate: 1, createdAt: -1 },
      'dueDate:desc': { dueDate: -1, createdAt: -1 },
      createdAt: { createdAt: -1 },
    }

    if (sort && !Object.hasOwn(sortOptions, sort)) {
      return res.status(400).json({
        message: 'Sort must be dueDate, dueDate:asc, dueDate:desc, or createdAt',
      })
    }

    const tasks = await Task.find(filter).sort(sortOptions[sort] || sortOptions.dueDate)
    res.status(200).json(tasks)
  } catch (error) {
    next(error)
  }
}

export async function getTaskById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ message: 'Task not found' })
    res.status(200).json(task)
  } catch (error) {
    next(error)
  }
}

export async function updateTask(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const { payload, error } = buildTaskPayload(req.body)
    if (error) return res.status(400).json({ message: error })

    const task = await Task.findByIdAndUpdate(req.params.id, { $set: payload }, {
      new: true,
      runValidators: true,
    })
    if (!task) return res.status(404).json({ message: 'Task not found' })
    res.status(200).json(task)
  } catch (error) {
    next(error)
  }
}

export async function deleteTask(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return invalidId(res)
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) return res.status(404).json({ message: 'Task not found' })
    res.status(200).json({ message: 'Task deleted successfully' })
  } catch (error) {
    next(error)
  }
}
