export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}

export function formatDate(value, options = {}) {
  if (!value) return '—'
  const date = new Date(value.endsWith?.('Z') ? value : `${value}Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value.endsWith?.('Z') ? value : `${value}Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function timeAgo(value) {
  if (!value) return '—'
  const date = new Date(value.endsWith?.('Z') ? value : `${value}Z`)
  const diff = Date.now() - date.getTime()
  if (Number.isNaN(diff)) return '—'
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(value)
}

export function percent(value) {
  return `${Math.round((value || 0) * 100)}%`
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export const statusStyles = {
  active: 'bg-blue-50 text-blue-700',
  claimed: 'bg-amber-50 text-amber-700',
  recovered: 'bg-emerald-50 text-emerald-700',
  closed: 'bg-slate-100 text-slate-600',
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  lost: 'bg-rose-50 text-rose-700',
  found: 'bg-teal-50 text-teal-700',
}

export const statusLabels = {
  active: 'Active',
  claimed: 'Claim approved',
  recovered: 'Recovered',
  closed: 'Closed',
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Not approved',
  lost: 'Lost',
  found: 'Found',
}

export const categoryEmoji = {
  Phone: '📱',
  Laptop: '💻',
  'ID Card': '🪪',
  Keys: '🔑',
  Bag: '🎒',
  Wallet: '👛',
  Books: '📚',
  Earbuds: '🎧',
  'Water Bottle': '🍶',
  Clothing: '🧥',
  Jewellery: '💍',
  Other: '📦',
}

export function toLocalInputValue(date = new Date()) {
  const offset = date.getTimezoneOffset()
  const local = new Date(date.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 16)
}

export function scoreTone(score) {
  if (score >= 0.75) return 'text-emerald-600'
  if (score >= 0.5) return 'text-aws-700'
  return 'text-slate-500'
}
