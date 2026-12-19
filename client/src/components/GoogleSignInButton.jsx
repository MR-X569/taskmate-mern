import { useEffect, useRef, useState } from 'react'
import { authApi, getApiErrorMessage } from '../services/taskApi'

export function GoogleSignInButton({ onCredential, onError }) {
  const containerRef = useRef(null)
  const [config, setConfig] = useState({ loaded: false, googleEnabled: false, googleClientId: null })

  useEffect(() => {
    let active = true
    authApi
      .config()
      .then((data) => {
        if (active) setConfig({ loaded: true, ...data })
      })
      .catch(() => {
        if (active) setConfig({ loaded: true, googleEnabled: false, googleClientId: null })
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!config.googleEnabled || !config.googleClientId || !containerRef.current) return

    function initButton() {
      if (!window.google?.accounts?.id || !containerRef.current) return
      window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: async (response) => {
          try {
            if (!response?.credential) {
              throw new Error('Google did not return a credential')
            }
            await onCredential(response.credential)
          } catch (error) {
            onError(getApiErrorMessage(error))
          }
        },
      })
      containerRef.current.replaceChildren()
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
        shape: 'rectangular',
      })
    }

    if (window.google?.accounts?.id) {
      initButton()
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = initButton
    document.head.appendChild(script)

    return () => {
      script.onload = null
    }
  }, [config.googleClientId, config.googleEnabled, onCredential, onError])

  if (!config.loaded) return null

  if (!config.googleEnabled) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs text-slate-500">
        Google Sign-In is ready to activate — add <code className="font-mono text-[11px] text-slate-700">GOOGLE_CLIENT_ID</code> in <code className="font-mono text-[11px] text-slate-700">server/.env</code>.
      </div>
    )
  }

  return <div ref={containerRef} className="flex justify-center" />
}
