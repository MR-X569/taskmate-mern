import { ArrowUpRight, CalendarDays, CircleAlert, Clock3, MoreHorizontal } from 'lucide-react'

const statusClasses = {
  Pending: 'bg-amber-50 text-amber-700',
  'In Progress': 'bg-blue-50 text-blue-700',
  Completed: 'bg-emerald-50 text-emerald-700',
}

const priorityClasses = {
  High: 'text-rose-600',
  Medium: 'text-amber-600',
  Low: 'text-slate-400',
}

function TaskRow({ task, variant }) {
  const deadlineIcon =
    variant === 'overdue' ? CircleAlert : variant === 'upcoming' ? CalendarDays : Clock3
  const DeadlineIcon = deadlineIcon

  return (
    <article className="flex gap-3 border-b border-slate-100 py-4 last:border-b-0 last:pb-0 first:pt-0">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-slate-50 text-slate-500">
        <span className={`size-2 rounded-full ${task.status === 'Completed' ? 'bg-emerald-500' : task.status === 'In Progress' ? 'bg-blue-500' : 'bg-amber-400'}`} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 flex-1 text-sm font-medium leading-5 text-slate-800">
            {task.title}
          </h3>
          {variant === 'recent' && (
            <button type="button" className="text-slate-300 transition hover:text-slate-600" aria-label={`More options for ${task.title}`}>
              <MoreHorizontal size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-1 truncate text-xs leading-5 text-slate-500">{task.description}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
            {task.category}
          </span>
          {variant === 'recent' && (
            <>
              <span className={`text-[11px] font-medium ${priorityClasses[task.priority]}`}>
                {task.priority} priority
              </span>
              <span className={`rounded-md px-2 py-1 text-[10px] font-medium ${statusClasses[task.status]}`}>
                {task.status}
              </span>
            </>
          )}
          {variant !== 'recent' && (
            <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${variant === 'overdue' ? 'text-rose-600' : 'text-slate-500'}`}>
              <DeadlineIcon size={13} aria-hidden="true" />
              {task.dueLabel}
            </span>
          )}
        </div>
      </div>
      {variant !== 'recent' && (
        <ArrowUpRight className="mt-1 shrink-0 text-slate-300" size={16} aria-hidden="true" />
      )}
    </article>
  )
}

export function TaskSection({ title, description, tasks, emptyMessage, variant }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-100/70 sm:p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 sm:text-base">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
        {variant === 'recent' && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600">
            {tasks.length} tasks
          </span>
        )}
      </div>
      {tasks.length > 0 ? (
        <div>
          {tasks.map((task) => (
            <TaskRow key={task.id || task.title} task={task} variant={variant} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
          {emptyMessage}
        </div>
      )}
    </section>
  )
}
