import { useCallback, useEffect, useState } from 'react'
import { BellRing, Check, CheckCheck, RefreshCw } from 'lucide-react'
import { getApiErrorMessage, notificationApi, reminderApi } from '../services/taskApi'

export function NotificationsPage({ onUnreadChange }) {
  const [notifications, setNotifications] = useState([])
  const [reminders, setReminders] = useState([])
  const [smsConfig, setSmsConfig] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    setIsLoading(true)
    setError('')
    try {
      const [notifData, remData] = await Promise.all([
        notificationApi.list(),
        reminderApi.list(),
      ])
      setNotifications(notifData.notifications || [])
      onUnreadChange?.(notifData.unreadCount || 0)
      setReminders(remData.reminders || [])
      setSmsConfig(remData.smsConfig || null)
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsLoading(false)
    }
  }, [onUnreadChange])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  async function handleMarkRead(id) {
    try {
      await notificationApi.markRead(id)
      await loadAll()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationApi.markAllRead()
      await loadAll()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    }
  }

  async function handleProcessDue() {
    setIsProcessing(true)
    setMessage('')
    setError('')
    try {
      const data = await reminderApi.processDue()
      setMessage(
        `Processed reminders: ${data.summary.sent} sent, ${data.summary.cancelled} cancelled, ${data.summary.failed} failed.`,
      )
      await loadAll()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Notification history</h2>
            <p className="mt-1 text-xs text-slate-500">Task deadline reminders and delivery status.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleProcessDue}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw size={13} className={isProcessing ? 'animate-spin' : ''} aria-hidden="true" />
              Check due reminders
            </button>
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 hover:bg-violet-100"
              >
                <CheckCheck size={14} aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        {message && (
          <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {message}
          </div>
        )}

        {isLoading ? (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
            Loading notifications...
          </p>
        ) : notifications.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
            No notifications yet. Enable reminders in your Profile to receive deadline alerts.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <article
                key={item._id}
                className={`flex items-start gap-3 py-4 first:pt-0 last:pb-0 ${item.read ? 'opacity-70' : ''}`}
              >
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-600">
                  <BellRing size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-medium text-slate-800">{item.title}</h3>
                    {!item.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(item._id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-violet-600 hover:bg-violet-50"
                      >
                        <Check size={12} aria-hidden="true" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{item.message}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-400">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 uppercase text-slate-600">
                      {item.channel}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 capitalize text-slate-600">
                      {item.deliveryStatus} ({item.provider})
                    </span>
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="self-start rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">Scheduled reminders</h2>
        {smsConfig && (
          <p className="mt-1 text-xs text-slate-500">
            SMS provider:{' '}
            <span className="font-medium uppercase text-slate-700">{smsConfig.provider}</span>
            {' — '}
            {smsConfig.liveDelivery
              ? 'Live Twilio delivery enabled'
              : 'Development mock mode (no real SMS sent)'}
          </p>
        )}

        <div className="mt-4 space-y-3">
          {reminders.length === 0 ? (
            <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              No reminders scheduled.
            </p>
          ) : (
            reminders.map((rem) => (
              <div key={rem._id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <p className="text-xs font-medium text-slate-800">
                  {rem.task?.title || 'Deleted task'}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Scheduled: {new Date(rem.scheduledFor).toLocaleString()}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2 text-[10px]">
                  <span className="rounded bg-white px-1.5 py-0.5 font-medium capitalize text-slate-600">
                    {rem.status}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 uppercase text-slate-500">
                    {rem.channel}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
