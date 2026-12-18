import mongoose from 'mongoose'
import { Task } from '../models/task.model.js'

function invalidId(res) {
  return res.status(400).json({ message: 'Invalid task ID' })
}

export async function createTask(req, res, next) {
  try {
    const task = await Task.create(req.body)
    res.status(201).json(task)
  } catch (error) {
    next(error)
  }
}

export async function getTasks(req, res, next) {
  try {
    const { search, status, priority, sort } = req.query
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
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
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
