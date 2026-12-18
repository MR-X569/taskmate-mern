import { CheckCircle2, Clock3, LayoutDashboard, ListTodo } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'All tasks', to: '/tasks', icon: ListTodo },
  { label: 'Pending tasks', to: '/pending', icon: Clock3 },
  { label: 'Completed tasks', to: '/completed', icon: CheckCircle2 },
]

export function Sidebar() {
  return (
    <aside className="border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between px-5 py-4 lg:px-6 lg:py-7">
        <NavLink to="/" className="flex items-center gap-3" aria-label="TaskMate dashboard">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-sm shadow-blue-200">
            t
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            Task<span className="text-blue-600">Mate</span>
          </span>
        </NavLink>
        <span className="hidden rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 lg:inline-flex">
          PERSONAL
        </span>
      </div>

      <div className="px-3 pb-3 lg:px-4 lg:pt-5">
        <p className="hidden px-3 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 lg:block">
          Workspace
        </p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={18}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto hidden p-4 lg:block">
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-white text-blue-600 shadow-sm">
            <CheckCircle2 size={17} aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-slate-800">You&apos;re doing great!</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Small steps every day add up to big progress.
          </p>
        </div>
        <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-1 pt-4">
          <div className="grid size-9 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
            AJ
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-800">Alex Johnson</p>
            <p className="text-xs text-slate-400">Personal workspace</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
