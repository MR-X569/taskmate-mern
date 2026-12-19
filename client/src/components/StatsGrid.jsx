import { Check, CircleDashed, ListChecks, Timer } from 'lucide-react'

const statIcons = {
  'Total tasks': ListChecks,
  'Pending tasks': CircleDashed,
  'In progress': Timer,
  Completed: Check,
}

const toneClasses = {
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600',
  green: 'bg-emerald-50 text-emerald-600',
}

export function StatsGrid({ stats, statsLoaded }) {
  return (
    <section aria-label="Task statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
      {stats.map((stat) => {
        const Icon = statIcons[stat.label]
        return (
          <article
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-100/70 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 sm:text-sm">{stat.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  {statsLoaded ? stat.value : '—'}
                </p>
              </div>
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg sm:size-10 ${toneClasses[stat.tone]}`}>
                <Icon size={19} strokeWidth={2} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-[11px] text-slate-400 sm:text-xs">
              {stat.label === 'Completed' ? 'You’re making progress' : 'In your workspace'}
            </p>
          </article>
        )
      })}
    </section>
  )
}
