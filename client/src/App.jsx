import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { StatsGrid } from './components/StatsGrid'
import { TaskModal } from './components/TaskModal'
import { TaskSection } from './components/TaskSection'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoginPage } from './pages/LoginPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'
import { getApiErrorMessage, notificationApi, taskApi } from './services/taskApi'

function WorkspaceShell() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [tasks, setTasks] = useState([])
  const [stats, setStats] = useState(null)
  const [unreadCount, setUnreadCount] = useState(0)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('createdAt')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)

  const requestSeqRef = useRef(0)

  const routeStatus = useMemo(() => {
    if (location.pathname === '/pending') return 'Pending'
    if (location.pathname === '/completed') return 'Completed'
    return ''
  }, [location.pathname])

  const isTaskView = ['/', '/tasks', '/pending', '/completed'].includes(location.pathname)
  const effectiveStatus = routeStatus || status

  // Clear manual status dropdown override when navigating between status routes
  useEffect(() => {
    setStatus('')
  }, [location.pathname])

  const loadUnreadCount = useCallback(async () => {
    try {
      const data = await notificationApi.list()
      setUnreadCount(data.unreadCount || 0)
    } catch {
      // Non-blocking badge refresh
    }
  }, [])

  const loadDashboard = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoading(true)
    setError('')
    try {
      const [nextTasks, nextStats] = await Promise.all([
        taskApi.list({
          search: search.trim() || undefined,
          status: effectiveStatus || undefined,
          priority: priority || undefined,
          category: category || undefined,
          sort,
        }),
        taskApi.stats(),
      ])
      if (seq !== requestSeqRef.current) return
      setTasks(nextTasks)
      setStats(nextStats)
    } catch (requestError) {
      if (seq !== requestSeqRef.current) return
      setError(getApiErrorMessage(requestError))
    } finally {
      if (seq === requestSeqRef.current) setIsLoading(false)
    }
  }, [category, effectiveStatus, priority, search, sort])

  useEffect(() => {
    if (!isTaskView) return
    const delay = search.trim() ? 250 : 0
    const timeoutId = window.setTimeout(loadDashboard, delay)
    return () => window.clearTimeout(timeoutId)
  }, [isTaskView, loadDashboard, search])

  useEffect(() => {
    loadUnreadCount()
  }, [loadUnreadCount])

  const statCards = useMemo(
    () => [
      { label: 'Total tasks', value: stats?.total ?? 0, tone: 'violet', hint: 'Across your account' },
      { label: 'Pending tasks', value: stats?.pending ?? 0, tone: 'amber', hint: 'Ready to complete' },
      { label: 'Completed', value: stats?.completed ?? 0, tone: 'green', hint: 'Finished tasks' },
      { label: 'Overdue', value: stats?.overdue ?? 0, tone: 'rose', hint: 'Past due & pending' },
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

  async function saveTask(taskPayload) {
    setIsSaving(true)
    setModalError('')
    try {
      if (editingTask) {
        await taskApi.update(editingTask._id, taskPayload)
      } else {
        await taskApi.create(taskPayload)
      }
      setIsTaskModalOpen(false)
      setEditingTask(null)
      await loadDashboard()
    } catch (requestError) {
      setModalError(getApiErrorMessage(requestError))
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

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  function handleStatusFilterChange(nextStatus) {
    setStatus(nextStatus)
    if (routeStatus && nextStatus !== routeStatus) {
      navigate('/tasks')
    }
  }

  function handleClearFilters() {
    setSearch('')
    setStatus('')
    setPriority('')
    setCategory('')
    setSort('createdAt')
    if (routeStatus) navigate('/tasks')
  }

  function openCreateModal() {
    setEditingTask(null)
    setModalError('')
    setIsTaskModalOpen(true)
  }

  function openEditModal(task) {
    setEditingTask(task)
    setModalError('')
    setIsTaskModalOpen(true)
  }

  const pageMeta = {
    '/': { title: 'Dashboard', subtitle: `Welcome back, ${user?.fullName || 'there'}` },
    '/tasks': { title: 'All tasks', subtitle: 'View, filter, and manage every task in your account' },
    '/pending': { title: 'Pending tasks', subtitle: 'Focus on what still needs to be completed' },
    '/completed': { title: 'Completed tasks', subtitle: 'Review finished tasks or reopen them anytime' },
    '/notifications': { title: 'Notifications', subtitle: 'Deadline reminders and delivery history' },
    '/profile': { title: 'Profile & Settings', subtitle: 'Manage your account, password, and reminders' },
  }[location.pathname] || { title: 'Dashboard', subtitle: '' }

  const sectionActions = {
    onEdit: openEditModal,
    onDelete: deleteTask,
    onStatusChange: changeStatus,
  }

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there'
  const showDashboardOverview = location.pathname === '/'
  const visibleTasks = showDashboardOverview ? tasks.slice(0, 8) : tasks

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar user={user} unreadCount={unreadCount} onLogout={handleLogout} />
      <main className="min-h-screen lg:pl-64">
        <Header
          title={pageMeta.title}
          subtitle={pageMeta.subtitle}
          search={search}
          onSearchChange={setSearch}
          onAddTask={isTaskView ? openCreateModal : undefined}
          status={effectiveStatus}
          priority={priority}
          category={category}
          sort={sort}
          onStatusChange={handleStatusFilterChange}
          onPriorityChange={setPriority}
          onCategoryChange={setCategory}
          onSortChange={setSort}
          onClearFilters={handleClearFilters}
          showFilters={isTaskView}
          unreadCount={unreadCount}
        />

        <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          {error && isTaskView && (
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

          {location.pathname === '/profile' ? (
            <ProfilePage onLogout={handleLogout} />
          ) : location.pathname === '/notifications' ? (
            <NotificationsPage onUnreadChange={setUnreadCount} />
          ) : (
            <>
              {showDashboardOverview && (
                <div className="mb-6">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                    Hello, {firstName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Here&apos;s what&apos;s happening with your tasks today.
                  </p>
                </div>
              )}

              <StatsGrid stats={statCards} statsLoaded={Boolean(stats)} />

              <div
                className={`mt-7 grid gap-6 ${
                  showDashboardOverview ? 'xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]' : ''
                }`}
              >
                <TaskSection
                  title={
                    routeStatus === 'Pending'
                      ? 'Pending tasks'
                      : routeStatus === 'Completed'
                        ? 'Completed tasks'
                        : showDashboardOverview
                          ? 'Recent tasks'
                          : 'All tasks'
                  }
                  description={
                    showDashboardOverview
                      ? 'Showing all matching tasks, newest first.'
                      : 'Complete, reopen, edit, or delete your tasks.'
                  }
                  tasks={visibleTasks}
                  emptyMessage={
                    isLoading
                      ? 'Loading tasks...'
                      : search || effectiveStatus || priority || category
                        ? 'No tasks match these filters. Try clearing filters.'
                        : 'No tasks yet. Add your first task to get started.'
                  }
                  isLoading={isLoading}
                  variant="recent"
                  {...sectionActions}
                />

                {showDashboardOverview && (
                  <div className="grid content-start gap-6">
                    <TaskSection
                      title="Upcoming deadlines"
                      description="Pending tasks coming up next."
                      tasks={upcomingTasks.slice(0, 4)}
                      emptyMessage={isLoading ? 'Loading tasks...' : 'No upcoming deadlines right now.'}
                      isLoading={isLoading}
                      variant="upcoming"
                      {...sectionActions}
                    />
                    <TaskSection
                      title="Overdue tasks"
                      description="Pending tasks past their due date."
                      tasks={overdueTasks.slice(0, 4)}
                      emptyMessage={isLoading ? 'Loading tasks...' : 'You’re all caught up. Nice work!'}
                      isLoading={isLoading}
                      variant="overdue"
                      {...sectionActions}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>

      {isTaskModalOpen && (
        <TaskModal
          task={editingTask}
          isSaving={isSaving}
          formError={modalError}
          onClose={() => {
            setIsTaskModalOpen(false)
            setEditingTask(null)
            setModalError('')
          }}
          onSubmit={saveTask}
        />
      )}
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { user, isCheckingAuth } = useAuth()
  if (isCheckingAuth) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">
        Loading TaskMate...
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}

function PublicOnlyRoute({ children }) {
  const { user, isCheckingAuth } = useAuth()
  if (isCheckingAuth) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">
        Loading TaskMate...
      </div>
    )
  }
  if (user) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/signup"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <WorkspaceShell />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
