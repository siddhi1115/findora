import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  FileSearch,
  LockKeyhole,
  MessageSquareText,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { EmptyState, Loading, PageHeader, StatCard, StatusBadge, TypeBadge } from '../components/ui'
import { api, assetUrl } from '../lib/api'
import { categoryEmoji, formatDateTime, timeAgo } from '../lib/utils'

function StatusTimeline({ claim }) {
  const steps = [
    { label: 'Submitted', done: true, detail: formatDateTime(claim.created_at) },
    {
      label: 'Admin review',
      done: claim.status !== 'pending',
      active: claim.status === 'pending',
      detail: claim.status === 'pending' ? 'In progress' : 'Evidence reviewed',
    },
    {
      label: claim.status === 'rejected' ? 'Not approved' : 'Ownership approved',
      done: claim.status === 'approved',
      rejected: claim.status === 'rejected',
      detail: claim.status === 'approved' ? formatDateTime(claim.reviewed_at) : claim.status === 'rejected' ? 'Claim closed' : 'Awaiting decision',
    },
    {
      label: 'Recovery confirmed',
      done: Boolean(claim.recovered_at),
      detail: claim.recovered_at ? formatDateTime(claim.recovered_at) : 'After pickup',
    },
  ]
  return (
    <div className="grid gap-2 sm:grid-cols-4">
      {steps.map((step, index) => (
        <div key={step.label} className="relative rounded-xl bg-slate-50 px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            {step.done ? (
              <CheckCircle2 size={13} className="text-emerald-500" />
            ) : step.rejected ? (
              <XCircle size={13} className="text-red-500" />
            ) : (
              <Clock3 size={13} className={step.active ? 'animate-pulse text-aws-500' : 'text-slate-300'} />
            )}
            <span className={`text-[9px] font-extrabold uppercase tracking-wider ${step.done ? 'text-emerald-700' : step.rejected ? 'text-red-600' : 'text-slate-400'}`}>
              {step.label}
            </span>
          </div>
          <p className="mt-1.5 text-[9px] font-medium text-slate-400">{step.detail}</p>
          {index < 3 && <span className="absolute -right-1.5 top-1/2 hidden h-px w-3 bg-slate-200 sm:block" />}
        </div>
      ))}
    </div>
  )
}

export default function MyClaims() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    let active = true
    api
      .get('/claims/mine')
      .then((data) => active && setClaims(data))
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const stats = useMemo(
    () => ({
      total: claims.length,
      pending: claims.filter((claim) => claim.status === 'pending').length,
      approved: claims.filter((claim) => claim.status === 'approved').length,
      recovered: claims.filter((claim) => claim.recovered_at).length,
    }),
    [claims],
  )
  const filtered = claims.filter((claim) => filter === 'all' || claim.status === filter)

  if (loading) return <Loading full label="Loading your private claims…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Ownership tracking"
        title="My claims"
        description="Track every private ownership claim from submission through admin verification and recovery."
      />

      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Claims submitted" value={stats.total} icon={ClipboardCheck} tone="navy" />
        <StatCard label="Pending review" value={stats.pending} icon={Clock3} tone="orange" />
        <StatCard label="Approved" value={stats.approved} icon={ShieldCheck} tone="emerald" />
        <StatCard label="Recovered" value={stats.recovered} icon={CheckCircle2} tone="teal" />
      </div>

      <div className="mb-4 flex items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-100 p-1 sm:w-fit">
        {[
          ['all', 'All claims'],
          ['pending', 'Pending'],
          ['approved', 'Approved'],
          ['rejected', 'Not approved'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`shrink-0 rounded-lg px-4 py-2 text-[11px] font-extrabold transition ${
              filter === value ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-navy-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="space-y-4">
          {filtered.map((claim) => (
            <article key={claim.id} className="card overflow-hidden">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                <Link
                  to={`/reports/${claim.report_id}`}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-navy-100"
                >
                  {claim.report?.image_url ? (
                    <img src={assetUrl(claim.report.image_url)} alt={claim.report.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-3xl">
                      {categoryEmoji[claim.report?.category] || '📦'}
                    </span>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={claim.status} />
                    {claim.report && <TypeBadge type={claim.report.item_type} />}
                    <span className="text-[10px] font-bold text-slate-400">{claim.reference}</span>
                  </div>
                  <Link to={`/reports/${claim.report_id}`} className="mt-2 block font-display text-lg font-extrabold text-navy-950 hover:text-aws-700">
                    {claim.report?.name || `Report #${claim.report_id}`}
                  </Link>
                  <p className="mt-1 text-[11px] font-semibold text-slate-400">
                    Submitted {timeAgo(claim.created_at)} · {claim.report?.location}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link to={`/reports/${claim.report_id}`} className="btn-secondary px-3 py-2 text-[11px]">
                    View report
                  </Link>
                </div>
              </div>

              <div className="border-t border-slate-100 bg-[#fbfcfe] p-5">
                <StatusTimeline claim={claim} />

                {claim.admin_note && (
                  <div className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 ${
                    claim.status === 'approved' ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
                  }`}>
                    <MessageSquareText size={15} className={claim.status === 'approved' ? 'mt-0.5 text-emerald-600' : 'mt-0.5 text-amber-600'} />
                    <div>
                      <p className={`text-[10px] font-extrabold uppercase tracking-wider ${claim.status === 'approved' ? 'text-emerald-800' : 'text-amber-800'}`}>
                        Admin note
                      </p>
                      <p className={`mt-1 text-xs font-medium leading-5 ${claim.status === 'approved' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {claim.admin_note}
                      </p>
                    </div>
                  </div>
                )}

                <details className="group mt-4 rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[11px] font-extrabold text-slate-600">
                    <span className="flex items-center gap-1.5"><LockKeyhole size={13} className="text-aws-600" /> Your private evidence</span>
                    <ChevronDown size={14} className="transition group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-slate-100 px-4 py-3">
                    <p className="whitespace-pre-line text-xs font-medium leading-6 text-slate-600">{claim.ownership_answer}</p>
                    <p className="mt-2 text-[9px] font-semibold text-slate-400">
                      Visible only to you and campus administrators.
                    </p>
                  </div>
                </details>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FileSearch}
          title={claims.length ? 'No claims in this status' : 'No ownership claims yet'}
          description="When you find a report that belongs to you, open it and submit a private claim with identifying evidence."
          action={<Link to="/browse" className="btn-primary">Browse reports</Link>}
        />
      )}
    </div>
  )
}
