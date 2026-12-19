import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react'

const statusClasses = {
  Pending: 'bg-amber-50 text-amber-700',
  Completed: 'bg-emerald-50 text-emerald-700',
}

const priorityClasses = {
  High: 'text-rose-600',
  Medium: 'text-amber-600',
  Low: 'text-slate-500',
}

function formatDueDate(value) {
  if (!value) return 'No due date'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function TaskRow({ task, variant, onEdit, onDelete, onStatusChange }) {
  const DeadlineIcon = variant === 'overdue' ? CircleAlert : variant === 'upcoming' ? CalendarDays : Clock3
  const isCompleted = task.status === 'Completed'

  return (
    <article className="flex gap-3 border-b border-slate-100 py-4 last:border-b-0 last:pb-0 first:pt-0">
      <button
        type="button"
        onClick={() => onStatusChange(task, isCompleted ? 'Pending' : 'Completed')}
        title={isCompleted ? 'Reopen task' : 'Mark as completed'}
        aria-label={isCompleted ? `Reopen ${task.title}` : `Complete ${task.title}`}
        className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border transition ${
          isCompleted
            ? 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
            : 'border-slate-200 bg-white text-slate-300 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600'
        }`}
      >
        <CheckCircle2 size={16} aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`min-w-0 flex-1 text-sm font-medium leading-5 ${
              isCompleted ? 'text-slate-400 line-through' : 'text-slate-800'
            }`}
          >
            {task.title}
          </h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onStatusChange(task, isCompleted ? 'Pending' : 'Completed')}
              aria-label={isCompleted ? `Reopen ${task.title}` : `Mark ${task.title} completed`}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              {isCompleted ? (
                <>
                  <RotateCcw size={12} aria-hidden="true" />
                  Reopen
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} aria-hidden="true" />
                  Complete
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit ${task.title}`}
              className="rounded p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-violet-600"
            >
              <Pencil size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`Delete ${task.title}`}
              className="rounded p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
        {task.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
            {task.description}
          </p>
        )}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
            {task.category}
          </span>
          <span className={`text-[11px] font-medium ${priorityClasses[task.priority]}`}>
            {task.priority} priority
          </span>
          <span className={`rounded-md px-2 py-1 text-[10px] font-medium ${statusClasses[task.status]}`}>
            {task.status}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
              variant === 'overdue' ? 'text-rose-600' : 'text-slate-500'
            }`}
          >
            <DeadlineIcon size={13} aria-hidden="true" />
            {formatDueDate(task.dueDate)}
          </span>
        </div>
      </div>
    </article>
  )
}

export function TaskSection({
  title,
  description,
  tasks,
  emptyMessage,
  isLoading,
  variant,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-100/70 sm:p-5">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 sm:text-base">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
        </div>
        {variant === 'recent' && (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-violet-600">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </span>
        )}
      </div>
      {tasks.length > 0 ? (
        <div aria-busy={isLoading}>
          {tasks.map((task) => (
            <TaskRow
              key={task._id}
              task={task}
              variant={variant}
              onEdit={onEdit}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          ))}
          {isLoading && (
            <p className="pt-3 text-center text-xs text-slate-400">Refreshing tasks...</p>
          )}
        </div>
      ) : (
        <div
          role={isLoading ? 'status' : undefined}
          aria-live="polite"
          className="rounded-lg bg-slate-50 px-4 py-6 text-center text-xs text-slate-500"
        >
          {emptyMessage}
        </div>
      )}
    </section>
  )
}
