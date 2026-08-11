import Sidebar from '../components/Sidebar.jsx'
import WhatsAppConnectCard from '../components/WhatsAppConnectCard.jsx'

export default function DashboardPage() {
  const tenantId    = localStorage.getItem('tenantId')    || ''
  const companyName = localStorage.getItem('tenantName')  || 'Your Business'
  const phone       = localStorage.getItem('tenantPhone') || ''

  return (
    <div className="app-shell">
      <Sidebar tenantId={tenantId} />

      <main className="main-content">
        {/* Page Header */}
        <div className="page-header">
          <h1>WhatsApp Integration</h1>
          <p>
            Connect <strong style={{ color: 'var(--text-primary)' }}>{companyName}</strong>
            {phone && (
              <span style={{ color: 'var(--wa-green)', marginLeft: 6 }}>
                (+91 {phone})
              </span>
            )}
            {' '}to WhatsApp Business via Meta Cloud API.
          </p>
        </div>

        {/* Section Label */}
        <div style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '1px',
          color: 'var(--text-muted)',
          marginBottom: 14,
        }}>
          Meta Embedded Signup
        </div>

        {/* ── Core Feature: WhatsApp Connect ── */}
        <WhatsAppConnectCard tenantId={tenantId} />

        {/* ── How It Works ── */}
        <div style={{ marginTop: 32 }}>
          <div style={{
            fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: 14,
          }}>
            How It Works
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 14,
          }}>
            {[
              {
                step: '01',
                icon: '🔐',
                title: 'Connect via Facebook',
                desc: 'Click "Connect WhatsApp" to open the Meta Embedded Signup popup.',
              },
              {
                step: '02',
                icon: '📲',
                title: 'Select WABA & Phone',
                desc: 'Choose your WhatsApp Business Account and phone number from your Meta account.',
              },
              {
                step: '03',
                icon: '✅',
                title: 'Credentials Saved',
                desc: 'Your OAuth token is encrypted and saved. Webhooks are auto-subscribed.',
              },
              {
                step: '04',
                icon: '💬',
                title: 'Send Messages',
                desc: 'Your IndiaMart leads will now receive WhatsApp messages from your business number.',
              },
            ].map((item) => (
              <div key={item.step} className="card" style={{ padding: '20px 22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{
                    fontSize: 10, fontWeight: 800, color: 'var(--wa-green)',
                    background: 'rgba(37,211,102,0.1)',
                    border: '1px solid rgba(37,211,102,0.2)',
                    borderRadius: 4, padding: '2px 7px', letterSpacing: 1,
                  }}>{item.step}</span>
                  <span style={{ fontSize: 18 }}>{item.icon}</span>
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 5 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {item.desc}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Coming Soon ── */}
        <div style={{ marginTop: 32 }}>
          <div style={{
            fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: 14,
          }}>
            More Integrations (Coming Soon)
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 14,
          }}>
            {[
              { icon: '🤖', name: 'AI Auto-Reply',     desc: 'Auto-respond to inbound WhatsApp messages' },
              { icon: '📧', name: 'Email / SMTP',       desc: 'Send lead follow-ups via email' },
              { icon: '📊', name: 'Template Analytics', desc: 'Track template open & delivery rates' },
            ].map((item) => (
              <div key={item.name} className="card" style={{ opacity: 0.45, cursor: 'not-allowed', padding: '18px 20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{item.icon}</span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
