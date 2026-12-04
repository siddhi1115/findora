import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  PackageSearch,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import ReportCard from '../components/ReportCard'
import { EmptyState, PageHeader, Skeleton } from '../components/ui'
import { api } from '../lib/api'
import { cn } from '../lib/utils'

const initialFilters = {
  search: '',
  item_type: '',
  category: '',
  location: '',
  status: '',
  date_from: '',
}

export default function Browse() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    ...initialFilters,
    item_type: searchParams.get('item_type') || '',
  })
  const [searchInput, setSearchInput] = useState('')
  const [options, setOptions] = useState({ categories: [], locations: [] })
  const [result, setResult] = useState({ items: [], total: 0, pages: 1, page: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    api.get('/reports/meta/options').then(setOptions).catch(() => {})
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) =>
        current.search === searchInput ? current : { ...current, search: searchInput },
      )
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true
    setLoading(true)
    const query = new URLSearchParams({ page: String(page), page_size: '12' })
    Object.entries(filters).forEach(([key, value]) => {
      if (value) query.set(key, value)
    })
    if (filters.item_type) setSearchParams({ item_type: filters.item_type }, { replace: true })
    else setSearchParams({}, { replace: true })

    api
      .get(`/reports?${query.toString()}`)
      .then((data) => active && setResult(data))
      .catch(() => {})
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [filters, page, setSearchParams])

  const activeFilterCount = useMemo(
    () => Object.entries(filters).filter(([key, value]) => value && key !== 'search').length,
    [filters],
  )

  const update = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilters(initialFilters)
    setSearchInput('')
    setPage(1)
  }

  const typeTabs = [
    { value: '', label: 'All reports' },
    { value: 'lost', label: 'Lost items' },
    { value: 'found', label: 'Found items' },
  ]

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Campus report library"
        title="Browse every lost & found report"
        description="Search by item, filter by category and location, or inspect potential matches across the recovery network."
        action={
          <>
            <Link to="/reports/new?type=found" className="btn-secondary hidden sm:inline-flex">
              <BookOpenCheck size={16} /> Report found
            </Link>
            <Link to="/reports/new?type=lost" className="btn-primary">
              <Plus size={16} /> Report lost
            </Link>
          </>
        }
      />

      <div className="card mb-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search a phone, wallet, library, reference ID…"
              className="input-field pl-10 pr-9"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            <div className="flex shrink-0 rounded-xl bg-slate-100 p-1">
              {typeTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => update('item_type', tab.value)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-[11px] font-extrabold transition',
                    filters.item_type === tab.value
                      ? 'bg-white text-navy-950 shadow-sm'
                      : 'text-slate-500 hover:text-navy-900',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((value) => !value)}
              className={cn('btn-secondary shrink-0 px-3.5', showFilters && 'border-aws-300 bg-aws-50')}
            >
              <SlidersHorizontal size={15} /> Filters
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-aws-500 px-1.5 py-0.5 text-[9px] font-extrabold text-navy-950">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="input-label">Category</label>
              <select value={filters.category} onChange={(event) => update('category', event.target.value)} className="input-field">
                <option value="">All categories</option>
                {options.categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Location</label>
              <select value={filters.location} onChange={(event) => update('location', event.target.value)} className="input-field">
                <option value="">All locations</option>
                {options.locations.map((location) => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">Status</label>
              <select value={filters.status} onChange={(event) => update('status', event.target.value)} className="input-field">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="claimed">Claim approved</option>
                <option value="recovered">Recovered</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div className="flex items-end">
              <button type="button" onClick={clearFilters} className="btn-secondary w-full">
                <RotateCcw size={14} /> Reset filters
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400">
          <span className="font-extrabold text-navy-950">{result.total}</span> report{result.total === 1 ? '' : 's'} found
          {filters.search && <> for “{filters.search}”</>}
        </p>
        <span className="hidden items-center gap-1.5 rounded-full bg-aws-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-aws-700 sm:flex">
          <Sparkles size={10} /> AI matches recalculated live
        </span>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card overflow-hidden">
              <Skeleton className="h-44 rounded-none" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : result.items.length ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>

          {result.pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                className="btn-secondary px-3"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-bold text-slate-500">
                Page <span className="text-navy-950">{page}</span> of {result.pages}
              </span>
              <button
                type="button"
                disabled={page >= result.pages}
                onClick={() => setPage((value) => value + 1)}
                className="btn-secondary px-3"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState
          icon={activeFilterCount || filters.search ? Filter : PackageSearch}
          title={activeFilterCount || filters.search ? 'No reports match those filters' : 'No reports yet'}
          description={
            activeFilterCount || filters.search
              ? 'Try removing a filter or searching with a broader term.'
              : 'Be the first to report a lost or found item on campus.'
          }
          action={
            activeFilterCount || filters.search ? (
              <button type="button" onClick={clearFilters} className="btn-secondary">
                <RotateCcw size={14} /> Clear all filters
              </button>
            ) : (
              <Link to="/reports/new?type=lost" className="btn-primary">
                <Plus size={15} /> Create a report
              </Link>
            )
          }
        />
      )}
    </div>
  )
}
