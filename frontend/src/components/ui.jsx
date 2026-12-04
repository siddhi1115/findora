import { useEffect } from 'react'
import { AlertCircle, Loader2, X } from 'lucide-react'
import { cn, initials, statusLabels, statusStyles } from '../lib/utils'

export function Avatar({ user, size = 'md', className }) {
  const sizes = { sm: 'h-8 w-8 text-[10px]', md: 'h-10 w-10 text-xs', lg: 'h-12 w-12 text-sm' }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white ring-2 ring-white',
        sizes[size],
        className,
      )}
      style={{ backgroundColor: user?.avatar_color || '#10233d' }}
      title={user?.name}
    >
      {user?.initials || initials(user?.name || '')}
    </span>
  )
}

export function StatusBadge({ status, type, className }) {
  const label = statusLabels[status] || status || 'Unknown'
  return (
    <span className={cn('badge', statusStyles[status] || statusStyles.closed, className)}>
      {type && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {label}
    </span>
  )
}

export function TypeBadge({ type }) {
  return (
    <span className={cn('badge gap-1', statusStyles[type])}>
      <span className={cn('h-1.5 w-1.5 rounded-full', type === 'lost' ? 'bg-rose-500' : 'bg-teal-500')} />
      {type === 'lost' ? 'Lost' : 'Found'}
    </span>
  )
}

export function StatCard({ label, value, icon: Icon, helper, tone = 'orange', className }) {
  const tones = {
    orange: 'bg-aws-50 text-aws-700 ring-aws-100',
    navy: 'bg-navy-50 text-navy-700 ring-navy-100',
    teal: 'bg-teal-50 text-teal-700 ring-teal-100',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    rose: 'bg-rose-50 text-rose-700 ring-rose-100',
    blue: 'bg-blue-50 text-blue-700 ring-blue-100',
  }
  return (
    <div className={cn('card card-hover relative overflow-hidden p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-950">
            {value}
          </p>
          {helper && <p className="mt-1.5 text-xs font-medium text-slate-400">{helper}</p>}
        </div>
        {Icon && (
          <span className={cn('rounded-xl p-2.5 ring-1', tones[tone] || tones.orange)}>
            <Icon size={19} strokeWidth={2.2} />
          </span>
        )}
      </div>
    </div>
  )
}

export function ScoreBar({ label, value, weight, icon: Icon }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="flex items-center gap-1.5 text-slate-500">
          {Icon && <Icon size={12} />}
          {label}
          {weight && <span className="font-semibold text-slate-300">· {Math.round(weight * 100)}% wt</span>}
        </span>
        <span className="text-navy-900">{Math.round((value || 0) * 100)}%</span>
      </div>
      <div className="score-bar">
        <div className="score-fill" style={{ width: `${Math.max(1, (value || 0) * 100)}%` }} />
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => event.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5">
      <button
        type="button"
        className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close dialog"
      />
      <div
        className={cn(
          'relative max-h-[92vh] w-full animate-fadeUp overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl',
          sizes[size],
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 p-5 backdrop-blur sm:p-6">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-navy-950">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-14 text-center', className)}>
      {Icon && (
        <span className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-400">
          <Icon size={25} />
        </span>
      )}
      <h3 className="font-display text-lg font-extrabold text-navy-950">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Loading({ label = 'Loading FINDORA…', full = false }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 text-sm font-semibold text-slate-500', full ? 'min-h-[60vh]' : 'py-16')}>
      <Loader2 size={20} className="animate-spin text-aws-500" />
      {label}
    </div>
  )
}

export function PageHeader({ eyebrow, title, description, action, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-aws-600">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
        {children}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}

export function Alert({ children, tone = 'info', className }) {
  const tones = {
    info: 'border-blue-200 bg-blue-50 text-blue-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    error: 'border-red-200 bg-red-50 text-red-700',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  }
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium leading-6', tones[tone], className)}>
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-xl bg-[linear-gradient(90deg,#f1f5f9_25%,#e2e8f0_50%,#f1f5f9_75%)] bg-[length:200%_100%]',
        className,
      )}
    />
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 rounded-full transition',
        checked ? 'bg-aws-500' : 'bg-slate-200',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition',
          checked ? 'left-[22px]' : 'left-0.5',
        )}
      />
    </button>
  )
}
