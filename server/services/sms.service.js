export function getSmsProviderName() {
  const configured = (process.env.SMS_PROVIDER || 'mock').trim().toLowerCase()
  return configured === 'twilio' ? 'twilio' : 'mock'
}

export function isTwilioConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_FROM_NUMBER?.trim(),
  )
}

export function getSmsConfigStatus() {
  const provider = getSmsProviderName()
  return {
    provider,
    configured: provider === 'twilio' ? isTwilioConfigured() : true,
    liveDelivery: provider === 'twilio' && isTwilioConfigured(),
  }
}

/**
 * Sends an SMS message using the configured provider.
 * Falls back cleanly to a simulated delivery record in development mock mode.
 * Never claims real SMS delivery unless Twilio returns HTTP 2xx.
 */
export async function sendSms({ to, body }) {
  const provider = getSmsProviderName()

  if (!to || typeof to !== 'string') {
    return {
      ok: false,
      provider,
      deliveryStatus: 'failed',
      errorMessage: 'Recipient mobile number is missing',
    }
  }

  if (provider === 'twilio') {
    if (!isTwilioConfigured()) {
      return {
        ok: false,
        provider: 'twilio',
        deliveryStatus: 'failed',
        errorMessage: 'Twilio credentials are not configured',
      }
    }

    const sid = process.env.TWILIO_ACCOUNT_SID.trim()
    const token = process.env.TWILIO_AUTH_TOKEN.trim()
    const from = process.env.TWILIO_FROM_NUMBER.trim()
    const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`
    const authHeader = Buffer.from(`${sid}:${token}`).toString('base64')
    const formBody = new URLSearchParams({ To: to, From: from, Body: body })

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody,
      })

      if (!response.ok) {
        return {
          ok: false,
          provider: 'twilio',
          deliveryStatus: 'failed',
          errorMessage: `Twilio API rejected message (HTTP ${response.status})`,
        }
      }

      return {
        ok: true,
        provider: 'twilio',
        deliveryStatus: 'delivered',
        errorMessage: '',
      }
    } catch (error) {
      return {
        ok: false,
        provider: 'twilio',
        deliveryStatus: 'failed',
        errorMessage: error.message || 'SMS network error',
      }
    }
  }

  // Mock provider for local development & automated tests
  return {
    ok: true,
    provider: 'mock',
    deliveryStatus: 'simulated',
    errorMessage: '',
  }
}
