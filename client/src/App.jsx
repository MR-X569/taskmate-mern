import { useCallback, useEffect, useMemo, useState } from 'react'
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { StatsGrid } from './components/StatsGrid'
import { TaskModal } from './components/TaskModal'
import { TaskSection } from './components/TaskSection'
import { getApiErrorMessage, taskApi } from './services/taskApi'

function Dashboard() {
  const location = useLocation()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [sort, setSort] = useState('dueDate')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)

  const routeStatus = {
    '/pending': 'Pending',
    '/completed': 'Completed',
  }[location.pathname]
  const effectiveStatus = status || routeStatus || ''

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const [nextTasks, nextStats] = await Promise.all([
        taskApi.list({
          search: search.trim() || undefined,
          status: effectiveStatus || undefined,
          priority: priority || undefined,
          sort,
        }),
        taskApi.stats(),
      ])
      setTasks(nextTasks)
      setStats(nextStats)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [effectiveStatus, priority, search, sort])

  useEffect(() => {
    const timeoutId = window.setTimeout(loadDashboard, search ? 250 : 0)
    return () => window.clearTimeout(timeoutId)
  }, [loadDashboard, search])

  const statCards = useMemo(
    () => [
      { label: 'Total tasks', value: stats?.total ?? 0, tone: 'blue' },
      { label: 'Pending tasks', value: stats?.pending ?? 0, tone: 'amber' },
      { label: 'In progress', value: stats?.inProgress ?? 0, tone: 'violet' },
      { label: 'Completed', value: stats?.completed ?? 0, tone: 'green' },
    ],
    [stats],
  )

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const upcomingTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === 'Completed') return false
    return new Date(task.dueDate) >= today
  })
  const overdueTasks = tasks.filter((task) => {
    if (!task.dueDate || task.status === 'Completed') return false
    return new Date(task.dueDate) < today
  })

  async function saveTask(task) {
    setIsSaving(true)
    setError('')
    try {
      if (editingTask) {
        await taskApi.update(editingTask._id, task)
      } else {
        await taskApi.create(task)
      }
      setIsTaskModalOpen(false)
      setEditingTask(null)
      await loadDashboard()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsSaving(false)
    }
  }

  async function changeStatus(task, nextStatus) {
    setError('')
    try {
      await taskApi.update(task._id, { status: nextStatus })
      await loadDashboard()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return
    setError('')
    try {
      await taskApi.remove(task._id)
      await loadDashboard()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  function openCreateModal() {
    setEditingTask(null)
    setIsTaskModalOpen(true)
  }

  function handleStatusFilterChange(nextStatus) {
    setStatus(nextStatus)
    if (!nextStatus && routeStatus) navigate('/tasks')
  }

  function openEditModal(task) {
    setEditingTask(task)
    setIsTaskModalOpen(true)
  }

  const sectionActions = {
    onEdit: openEditModal,
    onDelete: deleteTask,
    onStatusChange: changeStatus,
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar />
      <main className="min-h-screen lg:pl-64">
        <Header
          search={search}
          onSearchChange={setSearch}
          onAddTask={openCreateModal}
          status={status}
          priority={priority}
          sort={sort}
          onStatusChange={handleStatusFilterChange}
          onPriorityChange={setPriority}
          onSortChange={setSort}
        />
        <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-7 sm:px-6 lg:px-10 lg:pt-9">
          <div className="mb-7">
            <p className="mb-1 text-sm font-medium text-blue-600">Your workspace</p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Good morning, Alex
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Here&apos;s what&apos;s happening with your tasks today.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={loadDashboard}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          <StatsGrid stats={statCards} statsLoaded={Boolean(stats)} />

          <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
            <TaskSection
              title={effectiveStatus === 'Pending' ? 'Pending tasks' : 'Recent tasks'}
              description="Keep an eye on the work you have in motion."
              tasks={tasks.slice(0, 5)}
              emptyMessage={
                isLoading
                  ? 'Loading tasks...'
                  : search || effectiveStatus || priority
                    ? 'No tasks match these filters.'
                    : 'No tasks yet. Add your first task to get started.'
              }
              isLoading={isLoading}
              variant="recent"
              {...sectionActions}
            />
            <div className="grid content-start gap-6">
              <TaskSection
                title="Upcoming deadlines"
                description="Coming up next on your calendar."
                tasks={upcomingTasks.slice(0, 3)}
                emptyMessage={isLoading ? 'Loading tasks...' : 'No upcoming deadlines right now.'}
                isLoading={isLoading}
                variant="upcoming"
                {...sectionActions}
              />
              <TaskSection
                title="Overdue tasks"
                description="A little attention will get these back on track."
                tasks={overdueTasks.slice(0, 3)}
                emptyMessage={isLoading ? 'Loading tasks...' : 'You’re all caught up. Nice work!'}
                isLoading={isLoading}
                variant="overdue"
                {...sectionActions}
              />
            </div>
          </div>
        </div>
      </main>

      {isTaskModalOpen && (
        <TaskModal
          task={editingTask}
          isSaving={isSaving}
          onClose={() => {
            setIsTaskModalOpen(false)
            setEditingTask(null)
          }}
          onSubmit={saveTask}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Dashboard />
    </BrowserRouter>
  )
}
