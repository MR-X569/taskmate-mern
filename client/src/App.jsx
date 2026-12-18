import { useMemo, useState } from 'react'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { StatsGrid } from './components/StatsGrid'
import { TaskModal } from './components/TaskModal'
import { TaskSection } from './components/TaskSection'
import { initialTasks } from './data/tasks'

function Dashboard() {
  const location = useLocation()
  const [tasks, setTasks] = useState(initialTasks)
  const [search, setSearch] = useState('')
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)

  const visibleTasks = useMemo(() => {
    const routeFilter = {
      '/pending': 'Pending',
      '/completed': 'Completed',
    }[location.pathname]
    const normalizedSearch = search.trim().toLowerCase()

    return tasks.filter((task) => {
      const matchesRoute = !routeFilter || task.status === routeFilter
      const matchesSearch =
        !normalizedSearch ||
        `${task.title} ${task.description} ${task.category}`
          .toLowerCase()
          .includes(normalizedSearch)

      return matchesRoute && matchesSearch
    })
  }, [location.pathname, search, tasks])

  const stats = [
    { label: 'Total tasks', value: tasks.length, tone: 'blue' },
    {
      label: 'Pending tasks',
      value: tasks.filter((task) => task.status === 'Pending').length,
      tone: 'amber',
    },
    {
      label: 'In progress',
      value: tasks.filter((task) => task.status === 'In Progress').length,
      tone: 'violet',
    },
    {
      label: 'Completed',
      value: tasks.filter((task) => task.status === 'Completed').length,
      tone: 'green',
    },
  ]

  function addTask(task) {
    setTasks((currentTasks) => [{ ...task, id: crypto.randomUUID() }, ...currentTasks])
    setIsTaskModalOpen(false)
  }

  const recentTasks = visibleTasks.slice(0, 5)
  const upcomingTasks = visibleTasks.filter(
    (task) => task.deadlineType === 'upcoming',
  )
  const overdueTasks = visibleTasks.filter(
    (task) => task.deadlineType === 'overdue',
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar />
      <main className="min-h-screen lg:pl-64">
        <Header
          search={search}
          onSearchChange={setSearch}
          onAddTask={() => setIsTaskModalOpen(true)}
        />
        <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-7 sm:px-6 lg:px-10 lg:pt-9">
          <div className="mb-7">
            <p className="mb-1 text-sm font-medium text-blue-600">Your workspace</p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Good morning, Alex <span aria-hidden="true">✦</span>
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Here&apos;s what&apos;s happening with your tasks today.
            </p>
          </div>

          <StatsGrid stats={stats} />

          <div className="mt-7 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
            <TaskSection
              title={location.pathname === '/pending' ? 'Pending tasks' : 'Recent tasks'}
              description="Keep an eye on the work you have in motion."
              tasks={recentTasks}
              emptyMessage="No tasks match your search."
              variant="recent"
            />
            <div className="grid content-start gap-6">
              <TaskSection
                title="Upcoming deadlines"
                description="Coming up next on your calendar."
                tasks={upcomingTasks.slice(0, 3)}
                emptyMessage="No upcoming deadlines right now."
                variant="upcoming"
              />
              <TaskSection
                title="Overdue tasks"
                description="A little attention will get these back on track."
                tasks={overdueTasks.slice(0, 3)}
                emptyMessage="You’re all caught up. Nice work!"
                variant="overdue"
              />
            </div>
          </div>
        </div>
      </main>

      {isTaskModalOpen && (
        <TaskModal onClose={() => setIsTaskModalOpen(false)} onSubmit={addTask} />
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
