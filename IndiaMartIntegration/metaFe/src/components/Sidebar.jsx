import { useNavigate } from 'react-router-dom'

const NAV_ITEMS = [
  { icon: '📊', label: 'Overview',       section: 'main' },
  { icon: '💬', label: 'WhatsApp',       section: 'integrations', active: true },
  { icon: '📋', label: 'Leads',          section: 'main' },
  { icon: '📞', label: 'Click to Call',  section: 'main' },
]

export default function Sidebar({ tenantId }) {
  const navigate  = useNavigate()
  const name      = localStorage.getItem('tenantName')  || 'My Company'
  const phone     = localStorage.getItem('tenantPhone') || ''

  // Two-letter avatar from company name
  const initial = name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  function handleLogout() {
    localStorage.removeItem('tenantId')
    localStorage.removeItem('tenantName')
    localStorage.removeItem('tenantPhone')
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
        </div>
        <div>
          <div className="sidebar-logo-text">IndiaMart CRM</div>
          <div className="sidebar-logo-sub">Meta Integration</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div className="nav-label">Main</div>
        {NAV_ITEMS.filter((i) => i.section === 'main').map((item) => (
          <div key={item.label} className="nav-item">
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}

        <div className="nav-label" style={{ marginTop: 12 }}>Integrations</div>
        {NAV_ITEMS.filter((i) => i.section === 'integrations').map((item) => (
          <div key={item.label} className={`nav-item${item.active ? ' active' : ''}`}>
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </div>
        ))}
      </nav>

      {/* Tenant Info Footer */}
      <div className="sidebar-footer">
        <div className="tenant-badge">
          <div className="tenant-avatar">{initial}</div>
          <div className="tenant-info">
            <div className="tenant-name">{name}</div>
            {/* Show phone number, NOT the raw tenantId */}
            <div className="tenant-id-text">
              {phone ? `+91 ${phone}` : 'No phone set'}
            </div>
          </div>
        </div>
        <button
          id="logout-btn"
          className="btn btn-ghost btn-sm w-full"
          style={{ marginTop: 8 }}
          onClick={handleLogout}
        >
          ← Switch Account
        </button>
      </div>
    </aside>
  )
}
