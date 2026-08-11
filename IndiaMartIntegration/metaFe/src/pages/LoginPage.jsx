import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

/**
 * Generates a valid MongoDB ObjectId-compatible 24-character hex string.
 * This acts as the tenantId for this business in the backend.
 * In production, this would come from your backend after email/OTP signup.
 */
function generateObjectId() {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0')
  const randomPart = Array.from({ length: 16 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('')
  return timestamp + randomPart
}

export default function LoginPage() {
  const [companyName,   setCompanyName]   = useState('')
  const [phoneNumber,   setPhoneNumber]   = useState('')
  const [loading,       setLoading]       = useState(false)
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()

    const name  = companyName.trim()
    const phone = phoneNumber.trim()

    if (!name) {
      toast.error('Please enter your company name.')
      return
    }
    if (!phone || phone.length < 10) {
      toast.error('Please enter a valid phone number.')
      return
    }

    setLoading(true)

    // Generate a MongoDB ObjectId-compatible tenantId for this business.
    // In a real SaaS, your backend creates this after OTP/email verification.
    const tenantId = generateObjectId()

    localStorage.setItem('tenantId',     tenantId)
    localStorage.setItem('tenantName',   name)
    localStorage.setItem('tenantPhone',  phone)

    setTimeout(() => {
      toast.success(`Welcome, ${name}! Let's connect your WhatsApp. 🎉`)
      navigate('/dashboard')
    }, 500)
  }

  return (
    <div className="login-page">
      <div className="login-bg-glow" />

      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="#fff">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </div>
          <div className="login-logo-text">
            <h2>IndiaMart CRM</h2>
            <p>WhatsApp Business Integration</p>
          </div>
        </div>

        <h1 className="login-heading">Get Started</h1>
        <p className="login-subheading">
          Enter your business details to connect your WhatsApp Business Account
          and start sending messages to your IndiaMart leads.
        </p>

        <form onSubmit={handleSubmit} id="login-form">
          {/* Company Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="company-name-input">
              Company / Business Name <span style={{ color: '#f87171' }}>*</span>
            </label>
            <input
              id="company-name-input"
              type="text"
              className="form-input"
              placeholder="e.g. Acme Pvt. Ltd."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              autoComplete="organization"
              autoFocus
              required
            />
          </div>

          {/* Phone Number */}
          <div className="form-group">
            <label className="form-label" htmlFor="phone-input">
              Business Phone Number <span style={{ color: '#f87171' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                color: 'var(--text-muted)', fontSize: 14, userSelect: 'none',
              }}>+91</span>
              <input
                id="phone-input"
                type="tel"
                className="form-input"
                style={{ paddingLeft: 40 }}
                placeholder="9876543210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                autoComplete="tel"
                required
              />
            </div>
            <p className="form-hint">
              This is your registered WhatsApp Business number. It should match the
              number linked to your Meta Business Account.
            </p>
          </div>

          <div className="divider" />

          {/* What happens next — transparent info */}
          <div className="info-banner" style={{ marginBottom: 20 }}>
            <span>🔒</span>
            <span>
              After submitting, you'll connect your WhatsApp Business Account via
              <strong> Meta's Embedded Signup</strong>. Your OAuth credentials are
              encrypted and stored securely.
            </span>
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
          >
            {loading ? (
              <><span className="spinner" /> Setting up…</>
            ) : (
              <>Connect WhatsApp Business →</>
            )}
          </button>
        </form>

        <p style={{
          textAlign: 'center',
          fontSize: 11.5,
          color: 'var(--text-muted)',
          marginTop: 20,
          lineHeight: 1.7,
        }}>
          By continuing you agree to our Terms of Service.<br />
          Powered by <strong style={{ color: 'var(--wa-green)' }}>Meta Cloud API v26.0</strong>
        </p>
      </div>
    </div>
  )
}
