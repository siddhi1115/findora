import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Sparkles,
} from 'lucide-react'
import { EmptyState, Loading, PageHeader } from '../components/ui'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { cn, timeAgo } from '../lib/utils'

const typeConfig = {
  success: { icon: CheckCircle2, style: 'bg-emerald-50 text-emerald-600' },
  match: { icon: Sparkles, style: 'bg-aws-50 text-aws-600' },
  claim: { icon: ClipboardCheck, style: 'bg-blue-50 text-blue-600' },
  admin: { icon: ClipboardCheck, style: 'bg-violet-50 text-violet-600' },
  info: { icon: Info, style: 'bg-slate-100 text-slate-500' },
}

export default function Notifications() {
  const [data, setData] = useState({ items: [], unread: 0 })
  const [loading, setLoading] = useState(true)
  const [marking, setMarking] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()

  const load = () => {
    setLoading(true)
    api
      .get('/notifications')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const markAll = async () => {
    setMarking(true)
    try {
      await api.post('/notifications/read-all')
      setData((current) => ({
        unread: 0,
        items: current.items.map((item) => ({ ...item, is_read: true })),
      }))
      toast.success('All notifications marked as read.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setMarking(false)
    }
  }

  const openNotification = async (notification) => {
    if (!notification.is_read) {
      api.post(`/notifications/${notification.id}/read`).catch(() => {})
      setData((current) => ({
        unread: Math.max(0, current.unread - 1),
        items: current.items.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)),
      }))
    }
    if (notification.link) navigate(notification.link)
  }

  if (loading) return <Loading full label="Loading notifications…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="In-app updates"
        title="Notifications"
        description="Match alerts, claim decisions, recovery confirmations and admin updates in one place."
        action={
          data.unread > 0 ? (
            <button type="button" onClick={markAll} disabled={marking} className="btn-secondary">
              <CheckCheck size={16} /> Mark all read
            </button>
          ) : null
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="card overflow-hidden">
          {data.items.length ? (
            <div className="divide-y divide-slate-100">
              {data.items.map((notification) => {
                const config = typeConfig[notification.type] || typeConfig.info
                const Icon = config.icon
                return (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={cn(
                      'flex w-full items-start gap-3.5 p-4 text-left transition hover:bg-slate-50 sm:p-5',
                      !notification.is_read && 'bg-aws-50/30',
                    )}
                  >
                    <span className={cn('mt-0.5 rounded-xl p-2.5', config.style)}>
                      <Icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-extrabold text-navy-950">{notification.title}</span>
                        {!notification.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-aws-500" />}
                      </span>
                      <span className="mt-1 block text-xs font-medium leading-5 text-slate-500">{notification.message}</span>
                      <span className="mt-2 block text-[10px] font-semibold text-slate-400">{timeAgo(notification.created_at)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <EmptyState icon={Bell} title="You are all caught up" description="New matches and claim decisions will appear here." />
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-navy-950 p-5 text-white">
            <Bell size={20} className="text-aws-400" />
            <p className="mt-3 font-display text-lg font-extrabold">{data.unread} unread update{data.unread === 1 ? '' : 's'}</p>
            <p className="mt-1.5 text-[11px] font-medium leading-5 text-navy-200">
              FINDORA recomputes potential matches when reports are created and notifies you about meaningful leads.
            </p>
          </div>
          <div className="card p-5">
            <h3 className="font-display text-sm font-extrabold text-navy-950">Notification types</h3>
            <div className="mt-3 space-y-2.5">
              {[
                ['match', 'New potential match'],
                ['claim', 'Claim activity'],
                ['success', 'Approval or recovery'],
                ['admin', 'Administration update'],
              ].map(([type, label]) => {
                const config = typeConfig[type]
                const Icon = config.icon
                return (
                  <div key={type} className="flex items-center gap-2.5">
                    <span className={cn('rounded-lg p-1.5', config.style)}><Icon size={12} /></span>
                    <span className="text-[11px] font-semibold text-slate-500">{label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
