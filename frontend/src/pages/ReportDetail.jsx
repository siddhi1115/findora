import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileQuestion,
  Image as ImageIcon,
  Info,
  Loader2,
  LockKeyhole,
  MapPin,
  MessageSquareText,
  PackageSearch,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Tag,
  UserRound,
} from 'lucide-react'
import MatchCard from '../components/MatchCard'
import {
  Alert,
  Avatar,
  EmptyState,
  Loading,
  Modal,
  PageHeader,
  ScoreBar,
  StatusBadge,
  TypeBadge,
} from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, assetUrl } from '../lib/api'
import { categoryEmoji, formatDateTime, percent, timeAgo } from '../lib/utils'

export default function ReportDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user, isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [report, setReport] = useState(null)
  const [matches, setMatches] = useState(null)
  const [myClaim, setMyClaim] = useState(null)
  const [loading, setLoading] = useState(true)
  const [claimOpen, setClaimOpen] = useState(false)
  const [claimForm, setClaimForm] = useState({ ownership_answer: '', contact_phone: user?.phone || '' })
  const [claimLoading, setClaimLoading] = useState(false)
  const [claimError, setClaimError] = useState('')
  const [recomputing, setRecomputing] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [questions, setQuestions] = useState(null)
  const [questionLoading, setQuestionLoading] = useState(false)

  const load = async () => {
    const [reportData, matchData, claimsData] = await Promise.all([
      api.get(`/reports/${id}`),
      api.get(`/reports/${id}/matches`),
      api.get('/claims/mine').catch(() => []),
    ])
    setReport(reportData)
    setMatches(matchData)
    setMyClaim(claimsData.find((claim) => claim.report_id === reportData.id) || null)
  }

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      api.get(`/reports/${id}`),
      api.get(`/reports/${id}/matches`),
      api.get('/claims/mine').catch(() => []),
    ])
      .then(([reportData, matchData, claimsData]) => {
        if (!active) return
        setReport(reportData)
        setMatches(matchData)
        setMyClaim(claimsData.find((claim) => claim.report_id === reportData.id) || null)
      })
      .catch((err) => active && toast.error(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id])

  const submitClaim = async (event) => {
    event.preventDefault()
    setClaimError('')
    if (claimForm.ownership_answer.trim().length < 20) {
      setClaimError('Please provide at least 20 characters of specific identifying evidence.')
      return
    }
    setClaimLoading(true)
    try {
      const claim = await api.post(`/reports/${id}/claims`, {
        ownership_answer: claimForm.ownership_answer,
        contact_phone: claimForm.contact_phone || null,
      })
      setMyClaim(claim)
      setClaimOpen(false)
      setReport((current) => ({ ...current, has_claimed: true, claim_count: (current.claim_count || 0) + 1 }))
      toast.success('Private claim submitted. A campus admin will review it.')
    } catch (err) {
      setClaimError(err.message)
    } finally {
      setClaimLoading(false)
    }
  }

  const recompute = async () => {
    setRecomputing(true)
    try {
      const response = await api.post(`/reports/${id}/recompute`)
      setMatches(response)
      await load()
      toast.success('Matching engine recomputed successfully.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRecomputing(false)
    }
  }

  const generateQuestions = async () => {
    setQuestionLoading(true)
    try {
      const response = await api.post('/ai/verification-questions', {
        report_name: report.name,
        category: report.category,
        description: report.description,
      })
      setQuestions(response)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setQuestionLoading(false)
    }
  }

  if (loading) return <Loading full label="Loading report evidence…" />
  if (!report) return null

  const isOwner = report.reporter_id === user?.id
  const canClaim = !isOwner && !isAdmin && !myClaim && !['recovered', 'closed'].includes(report.status)
  const weightMap = matches?.weights || { image: 0.4, text: 0.3, location: 0.2, time: 0.1 }

  return (
    <div className="animate-fadeUp">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-950">
          <ArrowLeft size={14} /> Back to reports
        </button>
        <div className="flex items-center gap-2">
          {isOwner || isAdmin ? (
            <button type="button" onClick={recompute} disabled={recomputing} className="btn-secondary px-3 py-2 text-[11px]">
              {recomputing ? <Loader2 size={13} className="animate-spin" /> : <BrainCircuit size={13} />}
              Recompute matches
            </button>
          ) : null}
          {isAdmin && (
            <Link to="/admin/claims" className="btn-dark px-3 py-2 text-[11px]">
              <ShieldCheck size={13} /> Admin claims
            </Link>
          )}
        </div>
      </div>

      {searchParams.get('new') && (
        <div className="mb-5">
          <Alert tone="success">
            Report published. The multi-signal matcher ran immediately — review the ranked evidence below.
          </Alert>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.18fr_.82fr]">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="relative h-[280px] bg-navy-950 sm:h-[360px]">
              {report.image_url && !imageError ? (
                <img
                  src={assetUrl(report.image_url)}
                  alt={report.name}
                  onError={() => setImageError(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-navy-900 to-navy-950">
                  <span className="text-6xl">{categoryEmoji[report.category] || '📦'}</span>
                  <span className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-navy-400">No photo attached</span>
                </div>
              )}
              <div className="absolute left-4 top-4 flex gap-2">
                <TypeBadge type={report.item_type} />
                <StatusBadge status={report.status} />
              </div>
              <span className="absolute right-4 top-4 rounded-full bg-navy-950/75 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-white backdrop-blur">
                {report.reference}
              </span>
            </div>

            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-aws-50 text-aws-700">{report.category}</span>
                {report.detected_labels?.slice(0, 3).map((label) => (
                  <span key={label} className="badge bg-slate-100 text-slate-500">{label}</span>
                ))}
              </div>
              <h1 className="mt-3 font-display text-[26px] font-extrabold leading-tight tracking-tight text-navy-950 sm:text-[32px]">
                {report.name}
              </h1>
              <p className="mt-3 whitespace-pre-line text-sm font-medium leading-7 text-slate-600">{report.description}</p>

              <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
                {[
                  { icon: MapPin, label: 'Campus location', value: report.location },
                  { icon: CalendarDays, label: report.item_type === 'lost' ? 'Last seen' : 'Found on', value: formatDateTime(report.occurred_at) },
                  { icon: Clock3, label: 'Reported', value: timeAgo(report.created_at) },
                  { icon: ScanSearch, label: 'Image engine', value: report.embedding_engine?.split(' / ')[0] || 'Not available' },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
                    <item.icon size={15} className="mt-0.5 text-aws-600" />
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">{item.label}</p>
                      <p className="mt-0.5 text-xs font-bold text-navy-950">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <Avatar user={report.reporter} size="sm" />
                  <div>
                    <p className="text-xs font-extrabold text-navy-950">{report.reporter?.name}</p>
                    <p className="text-[10px] font-semibold text-slate-400">
                      {report.reporter?.department || 'Campus member'} · {report.reporter?.role}
                    </p>
                  </div>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-300">Reported by</span>
              </div>
            </div>
          </section>

          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-navy-950">
                  <BrainCircuit size={20} className="text-aws-600" /> Potential matches
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-400">
                  Top {matches?.items?.length || 0} of {report.match_count} · LOST ↔ FOUND only · every score explained
                </p>
              </div>
              <span className="rounded-full bg-navy-950 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-aws-300">
                {matches?.engine}
              </span>
            </div>

            {matches?.items?.length ? (
              <div className="space-y-3">
                {matches.items.map((match, index) => (
                  <div key={match.id} className="relative">
                    {index === 0 && (
                      <span className="absolute -top-2.5 left-4 z-10 rounded-full bg-aws-500 px-2.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wider text-navy-950 shadow-sm">
                        Best match
                      </span>
                    )}
                    <MatchCard match={match} detailed weights={weightMap} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileQuestion}
                title="No potential matches yet"
                description="New reports are compared automatically. Check back after more found or lost items are posted."
              />
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-slate-400">Ownership status</p>
            {myClaim ? (
              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <StatusBadge status={myClaim.status} />
                  <span className="text-[10px] font-bold text-slate-400">{myClaim.reference}</span>
                </div>
                <h3 className="mt-3 font-display text-base font-extrabold text-navy-950">
                  {myClaim.status === 'pending'
                    ? 'Your claim is awaiting review.'
                    : myClaim.status === 'approved'
                      ? 'Ownership verified by admin.'
                      : 'Claim was not approved.'}
                </h3>
                <p className="mt-1.5 text-xs font-medium leading-5 text-slate-500">
                  {myClaim.status === 'pending'
                    ? 'An administrator can read your private answer. Other students cannot.'
                    : myClaim.admin_note || 'Track the full claim history in My Claims.'}
                </p>
                <Link to="/claims" className="btn-secondary mt-4 w-full py-2.5 text-xs">
                  <ClipboardCheck size={14} /> Track this claim
                </Link>
              </div>
            ) : canClaim ? (
              <div className="mt-3">
                <h3 className="font-display text-base font-extrabold text-navy-950">Is this your item?</h3>
                <p className="mt-1.5 text-xs font-medium leading-5 text-slate-500">
                  Submit a private claim with one identifying detail that is not visible in the public photo.
                </p>
                <button type="button" onClick={() => setClaimOpen(true)} className="btn-primary mt-4 w-full">
                  <LockKeyhole size={15} /> Submit private claim
                </button>
                <p className="mt-2.5 text-center text-[9px] font-semibold leading-4 text-slate-400">
                  Claim answers are visible only to you and campus admins. AI never approves ownership.
                </p>
              </div>
            ) : isOwner ? (
              <div className="mt-3 rounded-xl bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-navy-950">
                  <UserRound size={14} /> This is your report
                </p>
                <p className="mt-1 text-[11px] font-medium leading-5 text-slate-500">
                  You cannot submit a claim on your own report. Review matches or manage your item status from admin-supported recovery.
                </p>
              </div>
            ) : (
              <div className="mt-3 rounded-xl bg-amber-50 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                  <Info size={14} /> Claims closed
                </p>
                <p className="mt-1 text-[11px] font-medium leading-5 text-amber-700">
                  This item is {report.status}. Claims are no longer accepted.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <ShieldCheck size={16} className="text-emerald-600" /> Safe recovery protocol
            </h3>
            <div className="mt-4 space-y-3">
              {[
                ['01', 'Submit specific proof privately'],
                ['02', 'Admin verifies identifying details'],
                ['03', 'Claim decision is recorded'],
                ['04', 'Recovery is confirmed in person'],
              ].map(([step, text]) => (
                <div key={step} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[8px] font-extrabold text-emerald-700">{step}</span>
                  <span className="text-[11px] font-semibold leading-5 text-slate-500">{text}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#fbfcfe] p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <Sparkles size={16} className="text-aws-600" /> How the score works
            </h3>
            <div className="mt-4 space-y-3">
              {[
                ['Image similarity', weightMap.image, ImageIcon],
                ['Text similarity', weightMap.text, MessageSquareText],
                ['Location proximity', weightMap.location, MapPin],
                ['Time proximity', weightMap.time, Clock3],
              ].map(([label, weight, Icon]) => (
                <div key={label} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-500"><Icon size={12} /> {label}</span>
                  <span className="font-extrabold text-navy-950">{Math.round(weight * 100)}%</span>
                </div>
              ))}
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 text-[9px] font-medium leading-4 text-slate-400">
              Total scores are the weighted sum of all four normalized components. Weights are configurable by environment.
            </p>
          </div>

          <div className="rounded-2xl border border-aws-200 bg-aws-50 p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <BrainCircuit size={16} className="text-aws-700" /> Need verification ideas?
            </h3>
            <p className="mt-2 text-[11px] font-medium leading-5 text-slate-600">
              Generate suggested ownership questions to discuss with an administrator.
            </p>
            <button type="button" onClick={generateQuestions} disabled={questionLoading} className="btn-secondary mt-3 w-full py-2 text-[11px]">
              {questionLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {questionLoading ? 'Generating…' : 'Generate questions'}
            </button>
            {questions && (
              <div className="mt-3 space-y-2">
                {questions.questions.map((question) => (
                  <p key={question} className="rounded-lg bg-white px-3 py-2 text-[10px] font-medium leading-4 text-slate-600">
                    {question}
                  </p>
                ))}
                <p className="text-[8px] font-medium leading-3 text-slate-400">{questions.disclaimer}</p>
              </div>
            )}
          </div>
        </aside>
      </div>

      <Modal
        open={claimOpen}
        onClose={() => setClaimOpen(false)}
        title="Submit a private ownership claim"
        subtitle={`For "${report.name}" · ${report.reference}`}
      >
        <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-blue-800">
            <LockKeyhole size={13} /> Privacy protected
          </p>
          <p className="mt-1 text-[10px] font-medium leading-4 text-blue-700">
            Your answer is visible only to you and campus administrators. It is never shown to the reporter
            or other students. AI does not approve claims.
          </p>
        </div>

        {claimError && <Alert tone="error" className="mb-4">{claimError}</Alert>}

        <form onSubmit={submitClaim} className="space-y-4">
          <div>
            <label htmlFor="ownership_answer" className="input-label">
              Identifying evidence
            </label>
            <textarea
              id="ownership_answer"
              rows={5}
              required
              minLength={20}
              maxLength={2000}
              value={claimForm.ownership_answer}
              onChange={(event) => setClaimForm({ ...claimForm, ownership_answer: event.target.value })}
              className="input-field resize-none leading-6"
              placeholder="Describe a hidden detail only the owner would know: a scratch, serial digits, lock-screen image, contents, engraving…"
            />
            <div className="mt-1 flex justify-between text-[9px] font-medium text-slate-400">
              <span>At least 20 characters</span>
              <span>{claimForm.ownership_answer.length} / 2000</span>
            </div>
          </div>
          <div>
            <label htmlFor="contact_phone" className="input-label">Contact phone (optional)</label>
            <input
              id="contact_phone"
              value={claimForm.contact_phone}
              onChange={(event) => setClaimForm({ ...claimForm, contact_phone: event.target.value })}
              className="input-field"
              placeholder="+91 98765 43210"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setClaimOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={claimLoading} className="btn-primary flex-1">
              {claimLoading ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
              {claimLoading ? 'Submitting…' : 'Submit private claim'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
