const API_BASE = import.meta.env.VITE_API_URL || '/api'
const ASSET_BASE = import.meta.env.VITE_ASSET_URL || ''

let authToken = localStorage.getItem('findora_token') || null

export function setToken(token) {
  authToken = token
  if (token) localStorage.setItem('findora_token', token)
  else localStorage.removeItem('findora_token')
}

export function getToken() {
  return authToken
}

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, headers = {}, isForm = false } = options
  const requestHeaders = { ...headers }
  if (authToken) requestHeaders.Authorization = `Bearer ${authToken}`
  if (body && !isForm) requestHeaders['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    })
  } catch {
    throw new ApiError('Unable to reach the FINDORA server. Is the backend running?', 0)
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text()

  if (!response.ok) {
    if (response.status === 401 && authToken) {
      setToken(null)
      window.dispatchEvent(new CustomEvent('findora:unauthorized'))
    }
    let detail = payload?.detail
    if (Array.isArray(detail)) {
      detail = detail.map((item) => item.msg || item.message).join(', ')
    }
    throw new ApiError(
      typeof detail === 'string' ? detail : 'Something went wrong. Please try again.',
      response.status,
      detail,
    )
  }
  return payload
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  postForm: (path, formData) => request(path, { method: 'POST', body: formData, isForm: true }),
  request,
}

export function assetUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${ASSET_BASE}${path}`
}
