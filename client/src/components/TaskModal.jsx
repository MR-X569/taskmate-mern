import { useState } from 'react'
import { X } from 'lucide-react'

export function TaskModal({ onClose, onSubmit }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Personal')
  const [dueLabel, setDueLabel] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      title: title.trim(),
      description: 'A new task added to your workspace.',
      category,
      status: 'Pending',
      priority: 'Medium',
      dueLabel: dueLabel || 'No date',
      deadlineType: dueLabel ? 'upcoming' : null,
    })
  }

  return (
    <div
      className="fixed inset-0 z-30 grid place-items-center bg-slate-950/30 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-task-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/10 sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 id="new-task-title" className="text-lg font-semibold text-slate-900">
              Add a new task
            </h2>
            <p className="mt-1 text-sm text-slate-500">What would you like to get done?</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Task name
            <input
              autoFocus
              required
              maxLength={100}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Plan the week ahead"
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              >
                <option>Personal</option>
                <option>Work</option>
                <option>Planning</option>
                <option>Design</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Due date
              <input
                type="date"
                value={dueLabel}
                onChange={(event) => setDueLabel(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-600 outline-none focus:border-blue-300 focus:ring-4 focus:ring-blue-50"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              Create task
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
