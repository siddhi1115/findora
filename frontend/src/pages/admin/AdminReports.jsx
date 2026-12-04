import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BrainCircuit,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Loader2,
  PackageCheck,
  RotateCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { EmptyState, Loading, Modal, PageHeader, StatusBadge, TypeBadge } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { api, assetUrl } from '../../lib/api'
import { categoryEmoji, cn, formatDateTime, timeAgo } from '../../lib/utils'

const statusOptions = [
  ['active', 'Active'],
  ['claimed', 'Claim approved'],
  ['recovered', 'Recovered'],
  ['closed', 'Closed'],
]

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')
  const [status, setStatus] = useState('all')
  const [busyId, setBusyId] = useState(null)
  const [recoveryTarget, setRecoveryTarget] = useState(null)
  const [recovering, setRecovering] = useState(false)
  const toast = useToast()

  const load = async () => {
    setLoading(true)
    try {
      const data = await api.get('/reports?page_size=50')
      setReports(data.items)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return reports.filter((report) => {
      const matchesSearch =
        !term ||
        report.name.toLowerCase().includes(term) ||
        report.location.toLowerCase().includes(term) ||
        report.reference.toLowerCase().includes(term) ||
        report.reporter?.name?.toLowerCase().includes(term)
      const matchesType = type === 'all' || report.item_type === type
      const matchesStatus = status === 'all' || report.status === status
      return matchesSearch && matchesType && matchesStatus
    })
  }, [reports, search, type, status])

  const changeStatus = async (report, nextStatus) => {
    if (nextStatus === report.status) return
    setBusyId(report.id)
    try {
      const updated = await api.patch(`/admin/reports/${report.id}`, { status: nextStatus })
      setReports((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      toast.success(`Report status updated to ${nextStatus}.`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const recompute = async (report) => {
    setBusyId(report.id)
    try {
      await api.post(`/admin/reports/${report.id}/recompute`)
      await load()
      toast.success('Matches recomputed.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const confirmRecovery = async () => {
    if (!recoveryTarget) return
    setRecovering(true)
    try {
      await api.post(`/admin/reports/${recoveryTarget.id}/confirm-recovery`)
      toast.success('Recovery confirmed. The report is now closed as recovered.')
      setRecoveryTarget(null)
      await load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRecovering(false)
    }
  }

  if (loading) return <Loading full label="Loading report inventory…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Admin inventory"
        title="Manage reports"
        description="Change report status, recompute matching evidence, and confirm physical item recovery."
        action={
          <Link to="/admin" className="btn-secondary">
            <ShieldCheck size={16} /> Admin overview
          </Link>
        }
      />

      <div className="card mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search report, location, reference or reporter…"
              className="input-field pl-10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            <div className="flex shrink-0 rounded-xl bg-slate-100 p-1">
              {[['all', 'All'], ['lost', 'Lost'], ['found', 'Found']].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setType(value)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-[11px] font-extrabold transition',
                    type === value ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="input-field w-auto shrink-0 py-2 text-[11px] font-bold">
              <option value="all">All statuses</option>
              {statusOptions.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filtered.length ? (
        <div className="card overflow-hidden">
          <div className="hidden border-b border-slate-100 px-5 py-3 lg:grid lg:grid-cols-[1.5fr_1fr_.8fr_.75fr_.85fr_1fr] lg:gap-4">
            {['Report', 'Reporter', 'Status', 'Claims', 'AI evidence', 'Manage'].map((head) => (
              <span key={head} className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{head}</span>
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {filtered.map((report) => (
              <div key={report.id} className="grid gap-3 px-4 py-4 transition hover:bg-slate-50/60 lg:grid-cols-[1.5fr_1fr_.8fr_.75fr_.85fr_1fr] lg:items-center lg:gap-4 lg:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-lg">
                    {report.image_url ? (
                      <img src={assetUrl(report.image_url)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      categoryEmoji[report.category] || '📦'
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <TypeBadge type={report.item_type} />
                      <span className="text-[9px] font-bold text-slate-300">{report.reference}</span>
                    </div>
                    <p className="mt-1 truncate text-xs font-extrabold text-navy-950">{report.name}</p>
                    <p className="truncate text-[9px] font-medium text-slate-400">{report.location} · {formatDateTime(report.occurred_at)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[8px] font-extrabold text-white"
                    style={{ backgroundColor: report.reporter?.avatar_color }}
                  >
                    {report.reporter?.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-navy-950">{report.reporter?.name}</p>
                    <p className="text-[9px] font-medium text-slate-400">{timeAgo(report.created_at)}</p>
                  </div>
                </div>

                <div><StatusBadge status={report.status} /></div>

                <div className="flex items-center gap-1.5">
                  <Users size={13} className="text-slate-400" />
                  <span className="text-xs font-extrabold text-navy-950">{report.claim_count}</span>
                  {report.pending_claim_count > 0 && (
                    <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[8px] font-extrabold text-amber-700">
                      {report.pending_claim_count} new
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-extrabold text-navy-950">{report.match_count} matches</p>
                  <p className="text-[9px] font-medium text-slate-400">
                    {report.top_match_score != null ? `Top ${Math.round(report.top_match_score * 100)}%` : 'No lead'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative">
                    <select
                      value={report.status}
                      disabled={busyId === report.id}
                      onChange={(event) => changeStatus(report, event.target.value)}
                      className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-[10px] font-bold text-slate-600 outline-none focus:border-aws-400"
                      aria-label="Change status"
                    >
                      {statusOptions.map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    {busyId === report.id ? (
                      <Loader2 size={11} className="absolute right-2 top-1/2 -translate-y-1/2 animate-spin text-slate-400" />
                    ) : (
                      <ChevronDown size={11} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => recompute(report)}
                    disabled={busyId === report.id}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-aws-700"
                    title="Recompute matches"
                  >
                    <RotateCw size={12} />
                  </button>
                  <Link
                    to={`/reports/${report.id}`}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-navy-950"
                    title="View report"
                  >
                    <ExternalLink size={12} />
                  </Link>
                  {report.status !== 'recovered' && (
                    <button
                      type="button"
                      onClick={() => setRecoveryTarget(report)}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-600 hover:bg-emerald-100"
                      title="Confirm recovery"
                    >
                      <PackageCheck size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState icon={Search} title="No reports match your filters" description="Broaden the search or reset the filters." />
      )}

      <Modal
        open={Boolean(recoveryTarget)}
        onClose={() => setRecoveryTarget(null)}
        title="Confirm item recovery"
        subtitle={recoveryTarget ? recoveryTarget.name : ''}
        size="sm"
      >
        {recoveryTarget && (
          <div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                <CheckCircle2 size={14} /> Physical handover confirmation
              </p>
              <p className="mt-1.5 text-[11px] font-medium leading-5 text-emerald-700">
                This will mark the report as recovered, timestamp the approved claim, and notify the owner.
                Only confirm after the item has been handed over in person.
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setRecoveryTarget(null)} className="btn-secondary flex-1">Cancel</button>
              <button type="button" onClick={confirmRecovery} disabled={recovering} className="btn-success flex-1">
                {recovering ? <Loader2 size={15} className="animate-spin" /> : <PackageCheck size={15} />}
                {recovering ? 'Confirming…' : 'Confirm recovery'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
