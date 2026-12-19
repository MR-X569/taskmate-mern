import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage, profileApi } from '../services/taskApi'

const reminderOptions = [
  { value: 15, label: '15 minutes before due date' },
  { value: 30, label: '30 minutes before due date' },
  { value: 60, label: '1 hour before due date' },
  { value: 180, label: '3 hours before due date' },
  { value: 1440, label: '1 day before due date' },
]

export function ProfilePage({ onLogout }) {
  const { user, setUser } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '')
  const [profilePicture, setProfilePicture] = useState(user?.profilePicture || '')
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC')
  const [remindersEnabled, setRemindersEnabled] = useState(Boolean(user?.remindersEnabled))
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(user?.reminderMinutesBefore || 60)
  const [smsConsent, setSmsConsent] = useState(Boolean(user?.smsConsent))

  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [pwMessage, setPwMessage] = useState('')
  const [pwError, setPwError] = useState('')
  const [isSavingPw, setIsSavingPw] = useState(false)

  const fieldClass =
    'mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50'

  async function handleProfileSubmit(event) {
    event.preventDefault()
    setProfileError('')
    setProfileMessage('')
    setIsSavingProfile(true)
    try {
      const data = await profileApi.update({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        profilePicture: profilePicture.trim(),
        timezone: timezone.trim(),
        remindersEnabled,
        reminderMinutesBefore: Number(reminderMinutesBefore),
        smsConsent,
      })
      setUser(data.user)
      setProfileMessage(data.message || 'Profile updated successfully')
    } catch (error) {
      setProfileError(getApiErrorMessage(error))
    } finally {
      setIsSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    setPwError('')
    setPwMessage('')
    if (newPassword !== confirmNewPassword) {
      setPwError('New password and confirmation do not match')
      return
    }
    setIsSavingPw(true)
    try {
      const data = await profileApi.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setPwMessage(data.message || 'Password changed successfully')
    } catch (error) {
      setPwError(getApiErrorMessage(error))
    } finally {
      setIsSavingPw(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Account &amp; Reminders</h2>
            <p className="mt-1 text-xs text-slate-500">
              Provider: <span className="font-medium capitalize text-slate-700">{user?.authProvider}</span>
              {' · '}
              Joined:{' '}
              <span className="font-medium text-slate-700">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            Sign out
          </button>
        </div>

        {profileError && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {profileError}
          </div>
        )}
        {profileMessage && (
          <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {profileMessage}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Full name
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Email address (read-only)
            <input
              type="email"
              readOnly
              value={user?.email || ''}
              className={`${fieldClass} bg-slate-50 text-slate-500`}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Mobile number
              <input
                type="tel"
                value={mobileNumber}
                onChange={(event) => setMobileNumber(event.target.value)}
                placeholder="+15551234567"
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Timezone
              <input
                type="text"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                placeholder="Asia/Kolkata or UTC"
                className={fieldClass}
              />
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700">
            Profile picture URL (optional)
            <input
              type="url"
              value={profilePicture}
              onChange={(event) => setProfilePicture(event.target.value)}
              placeholder="https://example.com/avatar.png"
              className={fieldClass}
            />
          </label>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">Task deadline reminders</h3>
            <label className="flex items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(event) => setRemindersEnabled(event.target.checked)}
                className="size-4 accent-violet-600"
              />
              Enable reminders for upcoming pending tasks
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Reminder timing
              <select
                value={reminderMinutesBefore}
                onChange={(event) => setReminderMinutesBefore(Number(event.target.value))}
                disabled={!remindersEnabled}
                className={`${fieldClass} h-10 text-xs disabled:opacity-50`}
              >
                {reminderOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={smsConsent}
                disabled={!remindersEnabled}
                onChange={(event) => setSmsConsent(event.target.checked)}
                className="mt-0.5 size-4 accent-violet-600"
              />
              <span>
                I consent to receive SMS reminders on my mobile number when a live SMS provider (Twilio) is configured.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSavingProfile}
            className="h-10 rounded-lg bg-violet-600 px-5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {isSavingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 self-start">
        <h2 className="text-base font-semibold text-slate-900">Change password</h2>
        <p className="mt-1 text-xs text-slate-500">
          {user?.authProvider === 'google'
            ? 'Your account uses Google Sign-In and does not store a local password.'
            : 'Use a strong password with uppercase, lowercase, and numbers.'}
        </p>

        {user?.authProvider === 'local' && (
          <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4">
            {pwError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {pwError}
              </div>
            )}
            {pwMessage && (
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {pwMessage}
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Current password
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              New password
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Confirm new password
              <input
                type="password"
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(event) => setConfirmNewPassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            <button
              type="submit"
              disabled={isSavingPw}
              className="h-10 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {isSavingPw ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}
