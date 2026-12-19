import { Bell, CheckCircle2, Clock3, LayoutDashboard, ListTodo, LogOut, UserCircle2 } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { BrandLogo } from './BrandLogo'

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'All tasks', to: '/tasks', icon: ListTodo },
  { label: 'Pending tasks', to: '/pending', icon: Clock3 },
  { label: 'Completed tasks', to: '/completed', icon: CheckCircle2 },
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Profile', to: '/profile', icon: UserCircle2 },
]

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function Sidebar({ user, unreadCount = 0, onLogout }) {
  return (
    <aside className="border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="flex items-center justify-between px-5 py-4 lg:px-6 lg:py-5">
        <NavLink to="/" className="flex items-center" aria-label="TaskMate dashboard">
          <BrandLogo className="h-12 w-auto" />
        </NavLink>
        <button
          type="button"
          onClick={onLogout}
          aria-label="Sign out"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-rose-600 lg:hidden"
        >
          <LogOut size={14} aria-hidden="true" />
          Sign out
        </button>
      </div>

      <div className="px-3 pb-3 lg:px-4 lg:pt-3">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-violet-50 text-violet-700'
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
                  <span className="flex-1">{label}</span>
                  {to === '/notifications' && unreadCount > 0 && (
                    <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-violet-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto hidden p-4 lg:block">
        <div className="border-t border-slate-100 pt-4">
          <NavLink
            to="/profile"
            className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-slate-50"
          >
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user.fullName}
                className="size-9 rounded-full object-cover"
              />
            ) : (
              <div className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
                {getInitials(user?.fullName)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">{user?.fullName || 'Account'}</p>
              <p className="truncate text-xs text-slate-400">{user?.email || ''}</p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut size={14} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </aside>
  )
}
