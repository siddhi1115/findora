import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpenCheck, BrainCircuit, PackageSearch, Plus, ScanSearch } from 'lucide-react'
import ReportCard from '../components/ReportCard'
import { EmptyState, Loading, PageHeader, StatCard } from '../components/ui'
import { api } from '../lib/api'
import { cn } from '../lib/utils'

export default function MyReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')

  useEffect(() => {
    let active = true
    api
      .get('/reports?mine=true&page_size=50')
      .then((data) => active && setReports(data.items))
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(
    () => reports.filter((report) => tab === 'all' || report.item_type === tab),
    [reports, tab],
  )

  const totals = useMemo(
    () => ({
      lost: reports.filter((report) => report.item_type === 'lost').length,
      found: reports.filter((report) => report.item_type === 'found').length,
      matches: reports.reduce((sum, report) => sum + report.match_count, 0),
    }),
    [reports],
  )

  if (loading) return <Loading full label="Loading your reports…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="My activity"
        title="My reports"
        description="Manage every item you have reported and revisit its AI-assisted matches."
        action={<Link to="/reports/new?type=lost" className="btn-primary"><Plus size={16} /> New report</Link>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Total reports" value={reports.length} icon={PackageSearch} tone="navy" />
        <StatCard label="Lost reports" value={totals.lost} icon={ScanSearch} tone="rose" />
        <StatCard label="Found reports" value={totals.found} icon={BookOpenCheck} tone="teal" />
        <StatCard label="Match leads" value={totals.matches} icon={BrainCircuit} tone="orange" />
      </div>

      <div className="mb-5 flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 sm:w-fit">
        {[
          ['all', 'All reports'],
          ['lost', 'Lost'],
          ['found', 'Found'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'flex-1 rounded-lg px-4 py-2 text-[11px] font-extrabold transition sm:flex-none',
              tab === value ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-navy-900',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={PackageSearch}
          title={tab === 'all' ? 'No reports yet' : `No ${tab} reports`}
          description="Create your first report to activate multimodal matching against the opposite report type."
          action={<Link to="/reports/new?type=lost" className="btn-primary"><Plus size={15} /> Report an item</Link>}
        />
      )}
    </div>
  )
}
