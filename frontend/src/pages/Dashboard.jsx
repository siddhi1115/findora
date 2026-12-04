import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileSearch,
  PackageSearch,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import MatchCard from '../components/MatchCard'
import ReportCard from '../components/ReportCard'
import { EmptyState, Loading, PageHeader, StatCard, StatusBadge, TypeBadge } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { formatDate, timeAgo } from '../lib/utils'

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    api
      .get('/dashboard/student')
      .then((response) => active && setData(response))
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Loading full label="Assembling your recovery workspace…" />

  const stats = data || {
    reports_total: 0,
    lost_total: 0,
    found_total: 0,
    active_total: 0,
    matches_total: 0,
    claims_total: 0,
    pending_claims: 0,
    unread_notifications: 0,
    recent_reports: [],
    recent_matches: [],
    recent_claims: [],
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Student workspace"
        title={`${greeting}, ${user?.name?.split(' ')[0]}.`}
        description="Here is what is happening across your lost and found reports today."
        action={
          <Link to="/reports/new?type=lost" className="btn-primary">
            <Plus size={16} /> New report
          </Link>
        }
      />

      <section className="relative mb-6 overflow-hidden rounded-3xl bg-navy-950 p-6 text-white shadow-soft sm:p-8">
        <div className="absolute inset-0 bg-mesh-navy" />
        <div className="absolute inset-0 bg-grid-light bg-[size:30px_30px] opacity-35" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-aws-300">
              <Sparkles size={11} /> {formatDate(new Date().toISOString(), { weekday: 'long' })} · Recovery network live
            </span>
            <h2 className="mt-4 max-w-xl font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {stats.matches_total > 0
                ? `${stats.matches_total} potential match${stats.matches_total === 1 ? '' : 'es'} in your recovery network.`
                : 'The best way to recover an item is a complete report.'}
            </h2>
            <p className="mt-2 max-w-lg text-xs font-medium leading-6 text-navy-200">
              {stats.matches_total > 0
                ? 'Review the evidence breakdown, then submit a private claim for any item that belongs to you.'
                : 'Add a clear photo, an accurate last-seen location, and identifying details to improve your match quality.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link to="/browse" className="btn-primary">
              <Search size={16} /> Browse found items
            </Link>
            <Link to="/reports/new?type=found" className="btn border border-white/15 bg-white/5 text-white hover:bg-white/10">
              <BookOpenCheck size={16} /> I found something
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="My reports" value={stats.reports_total} icon={PackageSearch} helper={`${stats.active_total} still active`} tone="navy" />
        <StatCard label="Potential matches" value={stats.matches_total} icon={BrainCircuit} helper="AI-assisted leads" tone="orange" />
        <StatCard label="Claims submitted" value={stats.claims_total} icon={ClipboardCheck} helper={`${stats.pending_claims} awaiting review`} tone="blue" />
        <StatCard label="Unread updates" value={stats.unread_notifications} icon={Bell} helper="In-app notifications" tone="emerald" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Top matches for you</h2>
              <p className="text-xs font-medium text-slate-400">Ranked by image, text, location and time evidence</p>
            </div>
            {stats.recent_matches.length > 0 && (
              <Link to="/browse" className="text-[11px] font-extrabold text-aws-700 hover:text-aws-600">
                Explore all
              </Link>
            )}
          </div>
          {stats.recent_matches.length ? (
            <div className="space-y-3">
              {stats.recent_matches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileSearch}
              title="No matches just yet"
              description="We recompute matches whenever a new report is posted. Make sure your lost report includes a photo and distinctive details."
              action={
                <Link to="/reports/new?type=lost" className="btn-dark">
                  Report a lost item
                </Link>
              }
            />
          )}
        </section>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-navy-950">Recovery checklist</h3>
              <TrendingUp size={16} className="text-emerald-500" />
            </div>
            <div className="mt-4 space-y-3.5">
              {[
                { done: stats.reports_total > 0, title: 'Create a report', copy: 'Photo + last seen location', link: '/reports/new?type=lost' },
                { done: stats.matches_total > 0, title: 'Review matches', copy: 'Check component evidence', link: '/browse' },
                { done: stats.claims_total > 0, title: 'Submit a private claim', copy: 'Only admins can read proof', link: '/browse' },
                { done: stats.pending_claims === 0 && stats.claims_total > 0, title: 'Claim reviewed', copy: 'Track admin decisions', link: '/claims' },
              ].map((item, index) => (
                <Link key={item.title} to={item.link} className="group flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                      item.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {item.done ? <CheckCircle2 size={13} /> : index + 1}
                  </span>
                  <span className="flex-1">
                    <span className={`block text-xs font-bold ${item.done ? 'text-slate-400 line-through' : 'text-navy-950 group-hover:text-aws-700'}`}>
                      {item.title}
                    </span>
                    <span className="block text-[10px] font-medium text-slate-400">{item.copy}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-aws-200 bg-gradient-to-br from-aws-50 to-white p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-aws-500 p-2 text-navy-950"><ShieldCheck size={16} /></span>
              <h3 className="font-display text-sm font-extrabold text-navy-950">How ownership works</h3>
            </div>
            <p className="mt-3 text-[11px] font-medium leading-5 text-slate-600">
              AI never approves ownership. Submit a private claim with a hidden identifying detail.
              A campus admin verifies it before any item is released.
            </p>
            <Link to="/ai-insights" className="mt-3 inline-flex items-center gap-1 text-[10px] font-extrabold text-aws-700">
              View AI transparency <ArrowRight size={11} />
            </Link>
          </div>
        </aside>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">My recent reports</h2>
              <p className="text-xs font-medium text-slate-400">Your latest lost and found activity</p>
            </div>
            <Link to="/my-reports" className="text-[11px] font-extrabold text-aws-700 hover:text-aws-600">
              Manage all
            </Link>
          </div>
          {stats.recent_reports.length ? (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {stats.recent_reports.slice(0, 4).map((report) => (
                <ReportCard key={report.id} report={report} compact />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={PackageSearch}
              title="Your report shelf is empty"
              description="Report a lost or found item to activate matching."
              action={<Link to="/reports/new?type=found" className="btn-primary">Create first report</Link>}
            />
          )}
        </section>

        <section>
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-extrabold text-navy-950">Claim activity</h2>
              <p className="text-xs font-medium text-slate-400">Your private ownership claims</p>
            </div>
            <Link to="/claims" className="text-[11px] font-extrabold text-aws-700 hover:text-aws-600">
              Track claims
            </Link>
          </div>
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {stats.recent_claims.length ? (
              stats.recent_claims.map((claim) => (
                <Link key={claim.id} to="/claims" className="block p-4 transition hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={claim.status} />
                        {claim.report && <TypeBadge type={claim.report.item_type} />}
                      </div>
                      <p className="mt-2 line-clamp-1 text-xs font-bold text-navy-950">
                        {claim.report?.name || `Report #${claim.report_id}`}
                      </p>
                    </div>
                    <Clock3 size={14} className="mt-1 shrink-0 text-slate-300" />
                  </div>
                  <p className="mt-1 text-[10px] font-medium text-slate-400">
                    Submitted {timeAgo(claim.created_at)} · {claim.reference}
                  </p>
                </Link>
              ))
            ) : (
              <div className="p-6 text-center">
                <ClipboardCheck size={22} className="mx-auto text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-500">No claims yet</p>
                <p className="mt-1 text-[10px] text-slate-400">Found your item? Submit a private claim from its report page.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
