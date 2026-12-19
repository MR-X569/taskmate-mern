import { Task } from '../models/task.model.js'

/**
 * Safely migrates any legacy tasks with status 'In Progress' to 'Pending'.
 * Idempotent: leaves 'Pending' and 'Completed' tasks untouched and never deletes tasks.
 */
export async function migrateLegacyTaskStatuses() {
  const result = await Task.collection.updateMany(
    { status: 'In Progress' },
    { $set: { status: 'Pending' } },
  )
  return { modifiedCount: result.modifiedCount || 0 }
}
