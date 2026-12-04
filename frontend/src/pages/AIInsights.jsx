import { useEffect, useState } from 'react'
import {
  Boxes,
  BrainCircuit,
  CheckCircle2,
  Cloud,
  Database,
  GitBranch,
  Image as ImageIcon,
  Info,
  Layers3,
  LockKeyhole,
  MessageSquareText,
  Network,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Waypoints,
  XCircle,
} from 'lucide-react'
import { Loading, PageHeader } from '../components/ui'
import { api } from '../lib/api'

const engines = [
  {
    key: 'clip_available',
    title: 'CLIP multimodal embeddings',
    pro: 'Active when installed and enabled',
    fallback: 'Perceptual color+grid image vectors + lexical hashing text vectors',
    icon: ImageIcon,
  },
  {
    key: 'faiss_available',
    title: 'FAISS vector retrieval',
    pro: 'IndexFlatIP candidate search',
    fallback: 'Exact NumPy cosine similarity',
    icon: Waypoints,
  },
]

export default function AIInsights() {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get('/system/status')
      .then(setStatus)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading full label="Reading engine telemetry…" />

  const weights = status?.weights || { image: 0.4, text: 0.3, location: 0.2, time: 0.1 }

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="AI transparency"
        title="How FINDORA's intelligence works"
        description="No black boxes. See exactly which engines are running, which fallbacks are active, and what the AI is never allowed to do."
        action={
          <span className={`badge ${status?.clipless_fallback ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {status?.ai_mode_label || 'Local fallback mode'}
          </span>
        }
      />

      <section className="relative mb-6 overflow-hidden rounded-3xl bg-navy-950 p-6 text-white sm:p-8">
        <div className="absolute inset-0 bg-mesh-navy" />
        <div className="absolute inset-0 bg-grid-light bg-[size:32px_32px] opacity-30" />
        <div className="relative grid gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[9px] font-extrabold uppercase tracking-[0.14em] text-aws-300">
              <Sparkles size={11} /> Runtime engine report
            </span>
            <h2 className="mt-4 max-w-xl font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
              {status?.clip_available ? 'CLIP multimodal matching is active.' : 'A clearly labelled local fallback is active.'}
            </h2>
            <p className="mt-2 max-w-xl text-xs font-medium leading-6 text-navy-200">
              {status?.message || 'FINDORA is running locally. AI assists with matching and drafting only.'}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['Image engine', status?.image_engine],
              ['Text engine', status?.text_engine],
              ['Vector engine', status?.vector_engine],
              ['Detection', status?.detection_engine],
              ['Writing AI', status?.llm_engine],
              ['Ownership decisions', 'Human admin only'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/10 bg-white/[0.055] p-3">
                <p className="text-[8px] font-extrabold uppercase tracking-wider text-navy-400">{label}</p>
                <p className="mt-1 text-[10px] font-bold leading-4 text-white">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-navy-950">Engine availability</h2>
                <p className="mt-1 text-xs font-medium text-slate-400">Honest status at every layer of the matching stack.</p>
              </div>
              <Network size={19} className="text-aws-600" />
            </div>
            <div className="mt-5 space-y-3">
              {engines.map((engine) => {
                const active = Boolean(status?.[engine.key])
                return (
                  <div key={engine.title} className="flex items-start gap-3 rounded-2xl border border-slate-200 p-4">
                    <span className={`rounded-xl p-2.5 ${active ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                      <engine.icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-navy-950">{engine.title}</p>
                        {active ? (
                          <span className="badge bg-emerald-50 text-emerald-700"><CheckCircle2 size={10} /> Active</span>
                        ) : (
                          <span className="badge bg-amber-50 text-amber-700">Fallback active</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] font-medium leading-5 text-slate-500">
                        {active ? engine.pro : engine.fallback}
                      </p>
                    </div>
                  </div>
                )
              })}
              {[
                ['YOLO object detection', status?.detection_engine, status?.detection_engine?.startsWith('YOLO')],
                ['Amazon Bedrock assistant', status?.llm_engine, status?.llm_engine?.startsWith('Amazon')],
              ].map(([title, value, active]) => (
                <div key={title} className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
                  <div>
                    <p className="text-sm font-extrabold text-navy-950">{title}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">{value}</p>
                  </div>
                  {active ? (
                    <CheckCircle2 size={18} className="text-emerald-500" />
                  ) : (
                    <XCircle size={18} className="text-slate-300" />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3.5 text-[10px] font-medium leading-5 text-amber-800">
              <Info size={14} className="mt-0.5 shrink-0" />
              FINDORA never labels fallback output as CLIP, YOLO or Bedrock. Enable optional engines through the
              backend environment only when the required models are installed and available.
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-navy-950">Matching weights</h2>
                <p className="mt-1 text-xs font-medium text-slate-400">Configurable evidence mix for LOST ↔ FOUND comparison.</p>
              </div>
              <BrainCircuit size={19} className="text-aws-600" />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                ['Image similarity', weights.image, ImageIcon, 'CLIP or perceptual fallback'],
                ['Text similarity', weights.text, MessageSquareText, 'CLIP text or lexical fallback'],
                ['Location proximity', weights.location, ScanSearch, 'Campus-aware fuzzy match'],
                ['Time proximity', weights.time, Layers3, 'Exponential time decay'],
              ].map(([label, weight, Icon, note]) => (
                <div key={label} className="rounded-2xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-white p-2 text-aws-600 shadow-sm"><Icon size={15} /></span>
                    <span className="font-display text-2xl font-extrabold text-navy-950">{Math.round(weight * 100)}%</span>
                  </div>
                  <p className="mt-3 text-xs font-extrabold text-navy-950">{label}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-400">{note}</p>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-aws-500" style={{ width: `${weight * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-emerald-600 p-2 text-white"><ShieldCheck size={16} /></span>
              <h3 className="font-display text-sm font-extrabold text-emerald-900">Hard safety boundary</h3>
            </div>
            <p className="mt-3 text-[11px] font-semibold leading-5 text-emerald-800">
              AI cannot approve ownership. Matching scores are leads, not decisions. Only authenticated campus
              administrators can approve or reject a claim.
            </p>
            <div className="mt-3 space-y-2 border-t border-emerald-200 pt-3">
              {['AI drafts descriptions', 'AI suggests verification questions', 'AI ranks candidate matches', 'Admin verifies proof', 'Admin confirms recovery'].map((item, index) => (
                <div key={item} className="flex items-center gap-2 text-[10px] font-semibold text-emerald-800">
                  {index < 3 ? <BrainCircuit size={11} /> : <ShieldCheck size={11} />}
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <LockKeyhole size={16} className="text-aws-600" /> Privacy boundaries
            </h3>
            <ul className="mt-3 space-y-2.5 text-[10px] font-medium leading-4 text-slate-500">
              <li className="flex gap-2"><ShieldAlert size={12} className="mt-0.5 shrink-0 text-aws-600" /> Claim evidence is returned only to its owner and admins.</li>
              <li className="flex gap-2"><ShieldAlert size={12} className="mt-0.5 shrink-0 text-aws-600" /> Public report payloads expose claim counts, never answers.</li>
              <li className="flex gap-2"><ShieldAlert size={12} className="mt-0.5 shrink-0 text-aws-600" /> Matching is strictly LOST vs FOUND, never same-type pairs.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-navy-950 p-5 text-white">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold"><Cloud size={16} className="text-aws-400" /> Future AWS topology</h3>
            <p className="mt-2 text-[10px] font-medium leading-5 text-navy-200">
              Local MVP, production-shaped seams. Each adapter is modular and optional.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {['Cognito', 'API Gateway', 'Lambda', 'S3', 'DynamoDB', 'EventBridge', 'Step Functions', 'SageMaker', 'Bedrock', 'OpenSearch', 'SNS', 'SES'].map((service) => (
                <span key={service} className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[8px] font-bold text-navy-200">
                  {service}
                </span>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 border-t border-white/10 pt-3 text-[9px] font-semibold text-navy-300">
              <Boxes size={12} /> <Database size={12} /> <GitBranch size={12} /> No AWS credentials required locally
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
