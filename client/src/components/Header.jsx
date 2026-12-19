import { Bell, Plus, RotateCcw, Search } from 'lucide-react'
import { Link } from 'react-router-dom'

const selectClass =
  'h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600 outline-none focus:border-violet-300 focus:ring-4 focus:ring-violet-50'

export function Header({
  title = 'Dashboard',
  subtitle = 'Manage your tasks and deadlines',
  search,
  onSearchChange,
  onAddTask,
  status,
  priority,
  category,
  sort,
  onStatusChange,
  onPriorityChange,
  onCategoryChange,
  onSortChange,
  onClearFilters,
  showFilters = true,
  unreadCount = 0,
}) {
  const hasActiveFilters = Boolean(search || status || priority || category || sort !== 'createdAt')

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
          <p className="hidden text-xs text-slate-500 sm:block">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          {showFilters && (
            <label className="relative hidden sm:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="h-10 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-violet-300 focus:bg-white focus:ring-4 focus:ring-violet-50 md:w-60"
              />
            </label>
          )}
          <Link
            to="/notifications"
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            className="relative flex size-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
          >
            <Bell size={18} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-semibold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
          {onAddTask && (
            <button
              type="button"
              onClick={onAddTask}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 sm:px-4"
            >
              <Plus size={17} aria-hidden="true" />
              <span className="hidden sm:inline">Add new task</span>
              <span className="sm:hidden">Add</span>
            </button>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-6 lg:px-10">
          <label className="sm:hidden">
            <span className="sr-only">Search tasks</span>
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search tasks..."
              className={`${selectClass} w-40`}
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => onStatusChange(event.target.value)}
              className={selectClass}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by priority</span>
            <select
              value={priority}
              onChange={(event) => onPriorityChange(event.target.value)}
              className={selectClass}
              aria-label="Filter by priority"
            >
              <option value="">All priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by category</span>
            <select
              value={category}
              onChange={(event) => onCategoryChange(event.target.value)}
              className={selectClass}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              <option value="Study">Study</option>
              <option value="Work">Work</option>
              <option value="Personal">Personal</option>
              <option value="Projects">Projects</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Sort tasks</span>
            <select
              value={sort}
              onChange={(event) => onSortChange(event.target.value)}
              className={selectClass}
              aria-label="Sort tasks"
            >
              <option value="createdAt">Recently created</option>
              <option value="dueDate">Due date: earliest</option>
              <option value="dueDate:desc">Due date: latest</option>
            </select>
          </label>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw size={13} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      )}
    </header>
  )
}
