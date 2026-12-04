import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  Loader2,
  LockKeyhole,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  XCircle,
} from 'lucide-react'
import {
  Avatar,
  EmptyState,
  Loading,
  Modal,
  PageHeader,
  StatusBadge,
  TypeBadge,
} from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { api, assetUrl } from '../../lib/api'
import { categoryEmoji, cn, formatDateTime, timeAgo } from '../../lib/utils'

export default function AdminClaims() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [selected, setSelected] = useState(null)
  const [note, setNote] = useState('')
  const [deciding, setDeciding] = useState(false)
  const [questions, setQuestions] = useState(null)
  const [questionLoading, setQuestionLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const toast = useToast()

  const load = async () => {
    setLoading(true)
    try {
      const data = await api.get('/admin/claims')
      setClaims(data)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const counts = useMemo(
    () => ({
      all: claims.length,
      pending: claims.filter((claim) => claim.status === 'pending').length,
      approved: claims.filter((claim) => claim.status === 'approved').length,
      rejected: claims.filter((claim) => claim.status === 'rejected').length,
    }),
    [claims],
  )

  const filtered = claims.filter((claim) => filter === 'all' || claim.status === filter)

  const openClaim = async (claim) => {
    setSelected(claim)
    setNote(claim.admin_note || '')
    setQuestions(null)
    setDetailLoading(true)
    try {
      const detail = await api.get(`/admin/claims/${claim.id}`)
      setSelected(detail)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDetailLoading(false)
    }
  }

  const decide = async (action) => {
    if (!selected) return
    setDeciding(true)
    try {
      await api.post(`/admin/claims/${selected.id}/${action}`, { admin_note: note || null })
      toast.success(action === 'approve' ? 'Ownership claim approved.' : 'Claim rejected.')
      setSelected(null)
      setNote('')
      await load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setDeciding(false)
    }
  }

  const suggestQuestions = async () => {
    if (!selected) return
    setQuestionLoading(true)
    try {
      const response = await api.post('/ai/verification-questions', {
        report_name: selected.report?.name || 'Lost item',
        category: selected.report?.category || 'Other',
        description: selected.report?.description || '',
      })
      setQuestions(response)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setQuestionLoading(false)
    }
  }

  if (loading) return <Loading full label="Loading private claim evidence…" />

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Admin review queue"
        title="Ownership claims"
        description="Verify private identifying evidence and make every ownership decision. AI never approves a claim."
        action={
          <Link to="/admin" className="btn-secondary">
            <ShieldCheck size={16} /> Admin overview
          </Link>
        }
      />

      <div className="mb-5 flex items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-100 p-1 sm:w-fit">
        {[
          ['pending', `Pending (${counts.pending})`],
          ['approved', `Approved (${counts.approved})`],
          ['rejected', `Not approved (${counts.rejected})`],
          ['all', `All (${counts.all})`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              'shrink-0 rounded-lg px-4 py-2 text-[11px] font-extrabold transition',
              filter === value ? 'bg-white text-navy-950 shadow-sm' : 'text-slate-500 hover:text-navy-900',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        <div className="card overflow-hidden">
          <div className="hidden border-b border-slate-100 px-5 py-3 md:grid md:grid-cols-[1.2fr_1.2fr_1fr_.7fr_.6fr] md:gap-4">
            {['Claimant', 'Item', 'Submitted', 'Status', 'Action'].map((head) => (
              <span key={head} className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-400">{head}</span>
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {filtered.map((claim) => (
              <div key={claim.id} className="grid gap-3 px-4 py-4 transition hover:bg-slate-50/70 md:grid-cols-[1.2fr_1.2fr_1fr_.7fr_.6fr] md:items-center md:gap-4 md:px-5">
                <div className="flex items-center gap-2.5">
                  <Avatar user={claim.claimant} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-navy-950">{claim.claimant?.name}</p>
                    <p className="truncate text-[9px] font-medium text-slate-400">{claim.claimant?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-base">
                    {claim.report?.image_url ? (
                      <img src={assetUrl(claim.report.image_url)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      categoryEmoji[claim.report?.category] || '📦'
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy-950">{claim.report?.name}</p>
                    <p className="text-[9px] font-semibold text-slate-400">{claim.reference}</p>
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-slate-400">
                  {timeAgo(claim.created_at)}
                  <span className="mt-0.5 block text-[9px] font-medium text-slate-300">{formatDateTime(claim.created_at)}</span>
                </div>
                <div><StatusBadge status={claim.status} /></div>
                <div>
                  <button type="button" onClick={() => openClaim(claim)} className="btn-secondary w-full px-3 py-2 text-[10px] md:w-auto">
                    {claim.status === 'pending' ? 'Review proof' : 'View decision'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={ClipboardCheck}
          title={filter === 'pending' ? 'No claims waiting for review' : 'No claims in this view'}
          description="When students submit private ownership evidence it will appear here for human review."
        />
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Review ownership claim"
        subtitle={selected ? `${selected.reference} · ${selected.claimant?.name}` : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            {detailLoading && <Loading label="Refreshing private evidence…" />}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-amber-800">
                  <LockKeyhole size={13} /> Private identifying evidence
                </p>
                <span className="badge bg-white text-amber-700">Admins only</span>
              </div>
              <p className="mt-3 whitespace-pre-line text-xs font-medium leading-6 text-amber-900">{selected.ownership_answer}</p>
              {selected.contact_phone && (
                <p className="mt-3 flex items-center gap-1.5 border-t border-amber-200 pt-2.5 text-[10px] font-bold text-amber-800">
                  <Phone size={11} /> {selected.contact_phone}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Claimant</p>
                <div className="mt-2 flex items-center gap-2">
                  <Avatar user={selected.claimant} size="sm" />
                  <div>
                    <p className="text-xs font-extrabold text-navy-950">{selected.claimant?.name}</p>
                    <p className="text-[9px] font-medium text-slate-400">{selected.claimant?.department || 'Campus member'}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Submitted</p>
                <p className="mt-2 text-xs font-bold text-navy-950">{formatDateTime(selected.created_at)}</p>
                <p className="mt-0.5 text-[9px] font-medium text-slate-400">{timeAgo(selected.created_at)}</p>
              </div>
            </div>

            {selected.report && (
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <TypeBadge type={selected.report.item_type} />
                      <StatusBadge status={selected.report.status} />
                    </div>
                    <p className="mt-2 text-sm font-extrabold text-navy-950">{selected.report.name}</p>
                    <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
                      {selected.report.location} · {formatDateTime(selected.report.occurred_at)}
                    </p>
                  </div>
                  <Link to={`/reports/${selected.report_id}`} className="btn-secondary shrink-0 px-3 py-2 text-[10px]">
                    View <ExternalLink size={11} />
                  </Link>
                </div>
                <p className="mt-3 line-clamp-3 text-[11px] font-medium leading-5 text-slate-500">{selected.report.description}</p>
              </div>
            )}

            {selected.status === 'pending' && (
              <>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-navy-950">
                        <Sparkles size={13} className="text-aws-600" /> AI verification prompts
                      </p>
                      <p className="mt-0.5 text-[9px] font-medium text-slate-400">
                        Suggestions only. AI cannot approve ownership.
                      </p>
                    </div>
                    <button type="button" onClick={suggestQuestions} disabled={questionLoading} className="btn-secondary px-3 py-2 text-[10px]">
                      {questionLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                      {questionLoading ? 'Generating…' : 'Generate questions'}
                    </button>
                  </div>
                  {questions && (
                    <div className="mt-3 space-y-2">
                      {questions.questions.map((question) => (
                        <div key={question} className="flex gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-medium leading-4 text-slate-600">
                          <MessageSquareText size={12} className="mt-0.5 shrink-0 text-aws-500" /> {question}
                        </div>
                      ))}
                      <p className="text-[8px] font-medium leading-3 text-slate-400">{questions.disclaimer}</p>
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="admin_note" className="input-label">Review note (visible to claimant)</label>
                  <textarea
                    id="admin_note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    className="input-field resize-none"
                    placeholder="Explain the decision, or list verification details checked…"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-[10px] font-medium leading-4 text-blue-700">
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  Approving verifies ownership and moves the report to “Claim approved”. Recovery must still be confirmed
                  in person from the report management screen.
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button type="button" onClick={() => setSelected(null)} className="btn-secondary flex-1">Cancel</button>
                  <button type="button" onClick={() => decide('reject')} disabled={deciding} className="btn-danger flex-1">
                    <XCircle size={15} /> Reject claim
                  </button>
                  <button type="button" onClick={() => decide('approve')} disabled={deciding} className="btn-success flex-1">
                    {deciding ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                    Approve ownership
                  </button>
                </div>
              </>
            )}

            {selected.status !== 'pending' && (
              <div className={cn('rounded-xl border p-4', selected.status === 'approved' ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50')}>
                <p className={cn('flex items-center gap-1.5 text-xs font-extrabold', selected.status === 'approved' ? 'text-emerald-800' : 'text-red-700')}>
                  {selected.status === 'approved' ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {selected.status === 'approved' ? 'Ownership approved' : 'Claim not approved'}
                </p>
                <p className={cn('mt-1.5 text-[11px] font-medium leading-5', selected.status === 'approved' ? 'text-emerald-700' : 'text-red-600')}>
                  {selected.admin_note || 'No note recorded.'}
                </p>
                <p className="mt-1.5 text-[9px] font-semibold text-slate-400">
                  Reviewed {formatDateTime(selected.reviewed_at)}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
