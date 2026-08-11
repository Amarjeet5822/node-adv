import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    // Required for ngrok to pass requests without browser warning redirect
    'ngrok-skip-browser-warning': 'true',
  },
})

/**
 * Exchange Meta OAuth code for an access token and save the WhatsApp account.
 * Calls: POST /api/whatsapp/auth/exchange-code
 */
export async function exchangeCode({ tenantId, code, wabaId, phoneNumberId }) {
  const { data } = await api.post('/whatsapp/auth/exchange-code', {
    tenantId,
    code,
    wabaId,
    phoneNumberId,
  })
  return data
}

/**
 * Get the current WhatsApp account connection status for a tenant.
 * Calls: GET /api/whatsapp/auth/status?tenantId=...
 */
export async function getAccountStatus(tenantId) {
  const { data } = await api.get('/whatsapp/auth/status', {
    params: { tenantId },
  })
  return data
}

/**
 * Disconnect the WhatsApp account for a tenant.
 * Calls: POST /api/whatsapp/auth/disconnect
 */
export async function disconnectAccount(tenantId) {
  const { data } = await api.post('/whatsapp/auth/disconnect', { tenantId })
  return data
}
