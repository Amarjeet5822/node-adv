/**
 * StatusBadge — displays connection status with colored dot + label.
 * Props:
 *   status: 'connected' | 'disconnected' | 'token_expired' | 'restricted' | string
 */
export default function StatusBadge({ status }) {
  const normalized = (status || 'unknown').toLowerCase().replace(' ', '_')

  const labels = {
    connected:     'Connected',
    disconnected:  'Disconnected',
    token_expired: 'Token Expired',
    restricted:    'Restricted',
    unknown:       'Unknown',
  }

  const label = labels[normalized] || status || 'Unknown'

  return (
    <span className={`status-badge badge-${normalized}`}>
      {label}
    </span>
  )
}
