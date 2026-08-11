import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { exchangeCode, getAccountStatus, disconnectAccount } from '../api/whatsapp.js'
import StatusBadge from './StatusBadge.jsx'

const META_APP_ID = import.meta.env.VITE_META_APP_ID

/**
 * Initializes the Facebook JS SDK using the fbAsyncInit pattern from Meta docs.
 * Uses v26.0 and autoLogAppEvents as per official documentation.
 */
function initFacebookSDK() {
  return new Promise((resolve) => {
    // fbAsyncInit is the correct hook — runs after the SDK script loads
    window.fbAsyncInit = function () {
      window.FB.init({
        appId:            META_APP_ID,
        autoLogAppEvents: true,   // ← required per Meta docs
        xfbml:            true,
        version:          'v26.0', // ← updated to latest stable version
      })
      resolve()
    }

    // If FB SDK already loaded before this component mounted, init immediately
    if (typeof window.FB !== 'undefined') {
      window.FB.init({
        appId:            META_APP_ID,
        autoLogAppEvents: true,
        xfbml:            true,
        version:          'v26.0',
      })
      resolve()
    }
  })
}

export default function WhatsAppConnectCard({ tenantId }) {
  const [sdkReady,    setSdkReady]    = useState(false)
  const [accountInfo, setAccountInfo] = useState(null)  // from getAccountStatus
  const [loadingStatus, setLoadingStatus] = useState(true)
  const [connecting,  setConnecting]  = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  // ─── 1. Initialize FB SDK on mount ─────────────────────────────────────────
  useEffect(() => {
    if (!META_APP_ID || META_APP_ID === 'your_meta_app_id_here') {
      console.warn('[WhatsApp] VITE_META_APP_ID is not set in .env')
    }
    initFacebookSDK().then(() => setSdkReady(true))
  }, [])

  // ─── 2. postMessage listener for WA_EMBEDDED_SIGNUP session info ────────────
  // Per Meta docs: use window.postMessage to receive WABA ID + Phone Number ID
  // as the user goes through the Embedded Signup flow. This is the RELIABLE way
  // to capture these IDs — more reliable than reading from FB.login authResponse.
  useEffect(() => {
    function handleSessionInfo(event) {
      // Security: only accept messages from facebook.com
      if (event.origin !== 'https://www.facebook.com') return

      try {
        const data = JSON.parse(event.data)
        if (data.type === 'WA_EMBEDDED_SIGNUP') {
          // data.event can be: 'FINISH', 'CANCEL', 'ERROR'
          if (data.event === 'FINISH') {
            const { phone_number_id, waba_id } = data.data
            console.log('[WA Embedded Signup] phone_number_id:', phone_number_id)
            console.log('[WA Embedded Signup] waba_id:', waba_id)
            // Store in sessionStorage so FB.login callback can read them
            sessionStorage.setItem('wa_phone_number_id', phone_number_id || '')
            sessionStorage.setItem('wa_waba_id', waba_id || '')
          } else if (data.event === 'CANCEL') {
            console.log('[WA Embedded Signup] User cancelled at step:', data.data?.current_step)
          } else if (data.event === 'ERROR') {
            console.error('[WA Embedded Signup] Error:', data.data?.error_message)
          }
        }
      } catch {
        // Non-JSON messages from other sources — safely ignore
      }
    }

    window.addEventListener('message', handleSessionInfo)
    return () => window.removeEventListener('message', handleSessionInfo)
  }, [])

  // ─── 2. Fetch current status on mount ──────────────────────────────────────
  const fetchStatus = useCallback(async () => {
    if (!tenantId) return
    setLoadingStatus(true)
    try {
      const res = await getAccountStatus(tenantId)
      if (res.success) {
        setAccountInfo(res.data)
      } else {
        // 404 → no account connected yet, that's fine
        setAccountInfo(null)
      }
    } catch (err) {
      // 404 means not connected yet — don't show error
      if (err?.response?.status !== 404) {
        console.error('[WhatsApp] Status fetch error:', err)
      }
      setAccountInfo(null)
    } finally {
      setLoadingStatus(false)
    }
  }, [tenantId])

  useEffect(() => {
    fetchStatus()
  }, [fetchStatus])

  // ─── 3. Launch Meta Embedded Signup ────────────────────────────────────────
  function handleConnect() {
    if (!sdkReady) {
      toast.error('Facebook SDK is still loading. Please wait a moment.')
      return
    }
    if (!META_APP_ID || META_APP_ID === 'your_meta_app_id_here') {
      toast.error('VITE_META_APP_ID is not configured in your .env file.')
      return
    }

    setConnecting(true)

    window.FB.login(
      async function (response) {
        if (response.authResponse) {
          const { code } = response.authResponse

          // Primary source: read wabaId & phoneNumberId captured by the
          // postMessage 'WA_EMBEDDED_SIGNUP' listener (most reliable per Meta docs)
          const wabaId        = sessionStorage.getItem('wa_waba_id')       ||
                                response.authResponse?.extras?.setup?.waba_id        || ''
          const phoneNumberId = sessionStorage.getItem('wa_phone_number_id') ||
                                response.authResponse?.extras?.setup?.phone_number_id || ''

          // Clean up session storage
          sessionStorage.removeItem('wa_waba_id')
          sessionStorage.removeItem('wa_phone_number_id')

          if (!wabaId || !phoneNumberId) {
            toast.error(
              'Could not retrieve WABA ID or Phone Number ID. ' +
              'Please ensure you selected a WhatsApp Business Account during signup.',
              { duration: 7000 }
            )
            setConnecting(false)
            return
          }

          toast.loading('Connecting your WhatsApp account…', { id: 'connect' })

          try {
            const res = await exchangeCode({ tenantId, code, wabaId, phoneNumberId })
            if (res.success) {
              toast.success('WhatsApp account connected successfully! 🎉', { id: 'connect' })
              await fetchStatus()
            } else {
              toast.error(res.message || 'Failed to connect account.', { id: 'connect' })
            }
          } catch (err) {
            const msg = err?.response?.data?.message || 'Server error during account connection.'
            toast.error(msg, { id: 'connect' })
          } finally {
            setConnecting(false)
          }
        } else {
          // User cancelled or closed the popup
          toast('WhatsApp connection was cancelled.', { icon: 'ℹ️' })
          setConnecting(false)
        }
      },
      {
        config_id: META_APP_ID,             // Your Embedded Signup Config ID from Meta App Dashboard
        response_type: 'code',              // Use authorization code flow (server-side)
        override_default_response_type: true,
        extras: {
          setup: {},
          featureType: '',
          sessionInfoVersion: '3',          // Required to receive postMessage session events
        },
      }
    )
  }

  // ─── 4. Disconnect account ──────────────────────────────────────────────────
  async function handleDisconnect() {
    if (!window.confirm('Are you sure you want to disconnect your WhatsApp account?')) return
    setDisconnecting(true)
    try {
      const res = await disconnectAccount(tenantId)
      if (res.success) {
        toast.success('WhatsApp account disconnected.')
        setAccountInfo(null)
      } else {
        toast.error(res.message || 'Failed to disconnect.')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Server error during disconnect.')
    } finally {
      setDisconnecting(false)
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────
  const isConnected = accountInfo?.status === 'connected'

  return (
    <div className="card" id="whatsapp-connect-card">
      {/* Card Header */}
      <div className="card-header">
        <div className="card-title-area">
          <div className="card-icon wa-icon">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="#25D366">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </div>
          <div>
            <div className="card-title">WhatsApp Business</div>
            <div className="card-subtitle">Powered by Meta Cloud API · Embedded Signup</div>
          </div>
        </div>

        {/* Status badge — only show when we have data */}
        {!loadingStatus && accountInfo && (
          <StatusBadge status={accountInfo.status} />
        )}
      </div>

      {/* ── Loading State ── */}
      {loadingStatus && (
        <div className="connect-section">
          <div className="spinner spinner-green" style={{ width: 28, height: 28, borderWidth: 3 }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Checking connection status…
          </p>
        </div>
      )}

      {/* ── Not Connected State ── */}
      {!loadingStatus && !isConnected && (
        <div className="connect-section">
          <div className="connect-illustration">💬</div>
          <div className="connect-heading">Connect Your WhatsApp Business Account</div>
          <p className="connect-desc">
            Click the button below to launch the Facebook login flow. You'll select your
            WhatsApp Business Account and grant the required permissions — your credentials
            are securely encrypted and stored on our servers.
          </p>

          <div className="info-banner" style={{ maxWidth: 420 }}>
            <span>ℹ️</span>
            <span>
              You'll need a <strong>WhatsApp Business Account (WABA)</strong> linked to your
              Meta Business Manager. Make sure your Facebook account has admin access to it.
            </span>
          </div>

          <button
            id="connect-whatsapp-btn"
            className="btn btn-primary btn-lg"
            onClick={handleConnect}
            disabled={connecting}
          >
            {connecting ? (
              <>
                <span className="spinner" />
                Connecting…
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                Connect with WhatsApp
              </>
            )}
          </button>

          {/* Steps */}
          <div style={{ display: 'flex', gap: 24, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {[
              { step: '1', label: 'Log in with Facebook' },
              { step: '2', label: 'Select WABA & Phone' },
              { step: '3', label: 'Grant Permissions' },
            ].map(({ step, label }) => (
              <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{
                  width: 22, height: 22, borderRadius: '50%',
                  background: 'rgba(37,211,102,0.15)',
                  border: '1px solid rgba(37,211,102,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700, color: 'var(--wa-green)', flexShrink: 0
                }}>{step}</span>
                <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Connected State ── */}
      {!loadingStatus && isConnected && accountInfo && (
        <div>
          {/* Success banner */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px',
            background: 'rgba(37,211,102,0.08)',
            border: '1px solid rgba(37,211,102,0.2)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: 20,
            fontSize: 13,
            color: 'var(--wa-green)',
          }}>
            <span style={{ fontSize: 16 }}>✅</span>
            <span>
              Your WhatsApp Business Account is <strong>connected and active</strong>.
              Messages and webhooks are being processed.
            </span>
          </div>

          {/* Account Info Grid */}
          <div className="status-grid">
            <div className="status-item">
              <div className="status-item-label">Phone Number</div>
              <div className="status-item-value">
                {accountInfo.displayPhoneNumber || '—'}
              </div>
            </div>

            <div className="status-item">
              <div className="status-item-label">WABA ID</div>
              <div className="status-item-value mono">
                {accountInfo.wabaId || '—'}
              </div>
            </div>

            <div className="status-item">
              <div className="status-item-label">Phone Number ID</div>
              <div className="status-item-value mono">
                {accountInfo.phoneNumberId || '—'}
              </div>
            </div>

            <div className="status-item">
              <div className="status-item-label">Quality Rating</div>
              <div className={`status-item-value quality-${accountInfo.qualityRating}`}>
                {{ GREEN: '🟢 Green', YELLOW: '🟡 Yellow', RED: '🔴 Red', UNKNOWN: '⚪ Unknown' }[accountInfo.qualityRating] || '—'}
              </div>
            </div>

            <div className="status-item">
              <div className="status-item-label">Webhook Subscribed</div>
              <div className="status-item-value">
                {accountInfo.isSubscribedToWebhooks ? '✅ Yes' : '❌ No'}
              </div>
            </div>

            <div className="status-item">
              <div className="status-item-label">Verification Status</div>
              <div className="status-item-value">
                {accountInfo.codeVerificationStatus || '—'}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-6" style={{ flexWrap: 'wrap' }}>
            <button
              id="refresh-status-btn"
              className="btn btn-ghost btn-sm"
              onClick={fetchStatus}
              disabled={loadingStatus}
            >
              {loadingStatus ? <span className="spinner" /> : '🔄'} Refresh Status
            </button>

            <button
              id="disconnect-whatsapp-btn"
              className="btn btn-danger btn-sm"
              onClick={handleDisconnect}
              disabled={disconnecting}
            >
              {disconnecting ? (
                <><span className="spinner" /> Disconnecting…</>
              ) : (
                '⚡ Disconnect Account'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
