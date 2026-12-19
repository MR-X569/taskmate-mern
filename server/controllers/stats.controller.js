import { Task } from '../models/task.model.js'

export async function getTaskStats(req, res, next) {
  try {
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)

    const [counts] = await Task.aggregate([
      { $match: { user: req.user._id } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          pending: [{ $match: { status: 'Pending' } }, { $count: 'count' }],
          completed: [{ $match: { status: 'Completed' } }, { $count: 'count' }],
          overdue: [
            {
              $match: {
                dueDate: { $ne: null, $lt: startOfToday },
                status: 'Pending',
              },
            },
            { $count: 'count' },
          ],
        },
      },
    ])

    res.status(200).json({
      total: counts.total[0]?.count ?? 0,
      pending: counts.pending[0]?.count ?? 0,
      completed: counts.completed[0]?.count ?? 0,
      overdue: counts.overdue[0]?.count ?? 0,
    })
  } catch (error) {
    next(error)
  }
}
