import { Bell, Plus, Search } from 'lucide-react'

export function Header({ search, onSearchChange, onAddTask }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="flex min-h-[76px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-slate-900">Dashboard</h1>
          <p className="hidden text-xs text-slate-500 sm:block">
            Your personal overview at a glance
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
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
              className="h-10 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50 md:w-60"
            />
          </label>
          <button
            type="button"
            aria-label="Notifications"
            className="hidden size-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 sm:flex"
          >
            <Bell size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white shadow-sm shadow-blue-200 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 sm:px-4"
          >
            <Plus size={17} aria-hidden="true" />
            <span className="hidden sm:inline">Add new task</span>
            <span className="sm:hidden">Add task</span>
          </button>
        </div>
      </div>
    </header>
  )
}
