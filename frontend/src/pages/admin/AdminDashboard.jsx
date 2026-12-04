import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileSearch,
  PackageCheck,
  PackageSearch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  Avatar,
  EmptyState,
  Loading,
  PageHeader,
  StatCard,
  StatusBadge,
  TypeBadge,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { api, assetUrl } from '../../lib/api'
import { categoryEmoji, formatDateTime, timeAgo } from '../../lib/utils'

const DONUT_COLORS = {
  active: '#3B82F6',
  claimed: '#FF9900',
  recovered: '#10B981',
  closed: '#94A3B8',
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState(null)
  const [pendingClaims, setPendingClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = async (withSpinner = false) => {
    if (withSpinner) setRefreshing(true)
    try {
      const [statsData, claimsData] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/claims?status=pending'),
      ])
      setStats(statsData)
      setPendingClaims(claimsData)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const donut = useMemo(() => {
    if (!stats?.status_breakdown?.length) return { gradient: 'conic-gradient(#e2e8f0 0 100%)', total: 0 }
    const total = stats.status_breakdown.reduce((sum, item) => sum + item.value, 0) || 1
    let cursor = 0
    const segments = stats.status_breakdown.map((item) => {
      const start = (cursor / total) * 100
      cursor += item.value
      const end = (cursor / total) * 100
      return `${DONUT_COLORS[item.name] || '#94A3B8'} ${start}% ${end}%`
    })
    return { gradient: `conic-gradient(${segments.join(', ')})`, total }
  }, [stats])

  const maxCategory = Math.max(1, ...(stats?.category_breakdown || []).map((item) => item.value))

  if (loading) return <Loading full label="Preparing the admin control room…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Admin control room"
        title={`Campus recovery overview`}
        description={`Signed in as ${user?.name}. Review claims, monitor matches and keep the recovery loop moving.`}
        action={
          <>
            <button type="button" onClick={() => load(true)} disabled={refreshing} className="btn-secondary">
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/admin/claims" className="btn-primary">
              <ClipboardCheck size={16} /> Review claims
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 xl:grid-cols-5">
        <StatCard label="Total reports" value={stats.total_reports} icon={PackageSearch} helper={`${stats.active_reports} active`} tone="navy" />
        <StatCard label="Pending claims" value={stats.pending_claims} icon={ClipboardCheck} helper="Needs admin decision" tone="orange" />
        <StatCard label="Recovered" value={stats.recovered_reports} icon={PackageCheck} helper={`${Math.round(stats.recovery_rate * 100)}% recovery rate`} tone="emerald" />
        <StatCard label="Students" value={stats.total_students} icon={Users} helper="Active accounts" tone="blue" />
        <StatCard label="Match leads" value={stats.matches_total} icon={BrainCircuit} helper="Across all reports" tone="rose" className="col-span-2 lg:col-span-1" />
      </div>

      {pendingClaims.length > 0 && (
        <section className="relative mt-6 overflow-hidden rounded-3xl bg-navy-950 p-6 text-white sm:p-7">
          <div className="absolute inset-0 bg-mesh-navy" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-aws-400/30 bg-aws-500/10 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.13em] text-aws-300">
                <Clock3 size={11} /> Admin action required
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold">
                {stats.pending_claims} ownership claim{stats.pending_claims === 1 ? '' : 's'} awaiting verification
              </h2>
              <p className="mt-1.5 text-xs font-medium text-navy-200">
                Private answers are visible to administrators only. AI suggestions are available, but the decision is yours.
              </p>
            </div>
            <Link to="/admin/claims" className="btn-primary shrink-0">
              Open claim review <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.1fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Report status mix</h2>
              <p className="text-xs font-medium text-slate-400">Current operational pipeline</p>
            </div>
            <TrendingUp size={18} className="text-emerald-500" />
          </div>
          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative h-40 w-40 shrink-0">
              <div className="absolute inset-0 rounded-full" style={{ background: donut.gradient }} />
              <div className="absolute inset-[18px] flex flex-col items-center justify-center rounded-full bg-white">
                <span className="font-display text-3xl font-extrabold text-navy-950">{donut.total}</span>
                <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">reports</span>
              </div>
            </div>
            <div className="w-full space-y-2.5">
              {stats.status_breakdown.map((item) => (
                <div key={item.name} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                  <span className="flex items-center gap-2 text-[11px] font-bold capitalize text-slate-600">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: DONUT_COLORS[item.name] }} />
                    {item.name}
                  </span>
                  <span className="text-xs font-extrabold text-navy-950">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-amber-600">Lost reports</p>
              <p className="mt-1 font-display text-xl font-extrabold text-amber-800">{stats.lost_reports}</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-[9px] font-extrabold uppercase tracking-wider text-teal-600">Found reports</p>
              <p className="mt-1 font-display text-xl font-extrabold text-teal-800">{stats.found_reports}</p>
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Categories in circulation</h2>
              <p className="text-xs font-medium text-slate-400">Where recovery demand is concentrated</p>
            </div>
            <Sparkles size={18} className="text-aws-500" />
          </div>
          <div className="mt-5 space-y-3.5">
            {stats.category_breakdown.length ? (
              stats.category_breakdown
                .slice()
                .sort((a, b) => b.value - a.value)
                .slice(0, 7)
                .map((item) => (
                  <div key={item.name}>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                      <span className="flex items-center gap-1.5 text-slate-600">
                        <span>{categoryEmoji[item.name] || '📦'}</span> {item.name}
                      </span>
                      <span className="text-navy-950">{item.value}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-aws-400 to-aws-600"
                        style={{ width: `${Math.max(6, (item.value / maxCategory) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
            ) : (
              <p className="text-xs text-slate-400">No category data yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Claims awaiting review</h2>
              <p className="text-xs font-medium text-slate-400">Private proof is shown only in the claim console</p>
            </div>
            <Link to="/admin/claims" className="text-[11px] font-extrabold text-aws-700 hover:text-aws-600">View all</Link>
          </div>
          {pendingClaims.length ? (
            <div className="card divide-y divide-slate-100 overflow-hidden">
              {pendingClaims.slice(0, 5).map((claim) => (
                <div key={claim.id} className="flex items-center gap-3.5 p-4">
                  <Avatar user={claim.claimant} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-extrabold text-navy-950">{claim.claimant?.name}</p>
                      <StatusBadge status="pending" />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-slate-500">{claim.report?.name}</p>
                    <p className="mt-0.5 text-[9px] font-medium text-slate-400">
                      {timeAgo(claim.created_at)} · {claim.reference}
                    </p>
                  </div>
                  <Link to="/admin/claims" className="btn-secondary shrink-0 px-3 py-2 text-[10px]">Review</Link>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CheckCircle2} title="Claim queue is clear" description="Every submitted ownership claim has been reviewed." />
          )}
        </section>

        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Recent reports</h2>
              <p className="text-xs font-medium text-slate-400">Latest entries across the network</p>
            </div>
            <Link to="/admin/reports" className="text-[11px] font-extrabold text-aws-700 hover:text-aws-600">Manage</Link>
          </div>
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {stats.recent_reports.slice(0, 5).map((report) => (
              <Link key={report.id} to={`/reports/${report.id}`} className="flex items-center gap-3 p-3.5 transition hover:bg-slate-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-lg">
                  {report.image_url ? (
                    <img src={assetUrl(report.image_url)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    categoryEmoji[report.category] || '📦'
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <TypeBadge type={report.item_type} />
                    <span className="text-[9px] font-bold text-slate-300">{report.reference}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] font-bold text-navy-950">{report.name}</span>
                  <span className="block text-[9px] font-medium text-slate-400">{formatDateTime(report.created_at)}</span>
                </span>
                <StatusBadge status={report.status} />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: ClipboardCheck, title: 'Review private claims', copy: 'Verify evidence and decide ownership.', to: '/admin/claims', accent: 'bg-aws-500 text-navy-950' },
          { icon: FileSearch, title: 'Manage all reports', copy: 'Change status and confirm recovery.', to: '/admin/reports', accent: 'bg-navy-950 text-white' },
          { icon: ShieldCheck, title: 'Inspect AI transparency', copy: 'See which engines are actually live.', to: '/ai-insights', accent: 'bg-emerald-600 text-white' },
        ].map((action) => (
          <Link key={action.title} to={action.to} className="card card-hover flex items-center gap-3.5 p-4">
            <span className={`rounded-xl p-2.5 ${action.accent}`}><action.icon size={17} /></span>
            <span>
              <span className="block text-xs font-extrabold text-navy-950">{action.title}</span>
              <span className="block text-[10px] font-medium text-slate-400">{action.copy}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
