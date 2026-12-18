import { Task } from '../models/task.model.js'

export async function getTaskStats(req, res, next) {
  try {
    const [counts] = await Task.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          pending: [{ $match: { status: 'Pending' } }, { $count: 'count' }],
          inProgress: [{ $match: { status: 'In Progress' } }, { $count: 'count' }],
          completed: [{ $match: { status: 'Completed' } }, { $count: 'count' }],
          overdue: [
            { $match: { dueDate: { $lt: new Date() }, status: { $ne: 'Completed' } } },
            { $count: 'count' },
          ],
        },
      },
    ])

    res.status(200).json({
      total: counts.total[0]?.count ?? 0,
      pending: counts.pending[0]?.count ?? 0,
      inProgress: counts.inProgress[0]?.count ?? 0,
      completed: counts.completed[0]?.count ?? 0,
      overdue: counts.overdue[0]?.count ?? 0,
    })
  } catch (error) {
    next(error)
  }
}
