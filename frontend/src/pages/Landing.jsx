import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  BrainCircuit,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Database,
  Fingerprint,
  Image as ImageIcon,
  Layers3,
  LockKeyhole,
  MapPin,
  Menu,
  ScanSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TextSearch,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'

const samplePhone = '/uploads/samples/phone.jpg'

function MiniScore({ icon: Icon, label, value, color }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-slate-400">
        <span className="flex items-center gap-1">
          <Icon size={9} /> {label}
        </span>
        <span className="text-slate-600">{value}%</span>
      </div>
      <div className="h-1 rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

export default function Landing() {
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const dashboardPath = user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/login'

  return (
    <div className="overflow-hidden bg-white">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 bg-mesh-navy" />
        <div className="absolute inset-0 bg-grid-light bg-[size:42px_42px] opacity-50" />
        <div className="absolute left-1/2 top-0 h-[540px] w-[820px] -translate-x-1/2 rounded-full bg-aws-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <nav className="flex h-20 items-center justify-between">
            <Link to="/">
              <Logo dark />
            </Link>
            <div className="hidden items-center gap-8 text-xs font-bold text-navy-200 md:flex">
              <a href="#how-it-works" className="transition hover:text-white">How it works</a>
              <a href="#matching" className="transition hover:text-white">Matching engine</a>
              <a href="#trust" className="transition hover:text-white">Trust & AI</a>
              <Link to={dashboardPath} className="transition hover:text-white">Demo workspace</Link>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="rounded-xl px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/10">
                Sign in
              </Link>
              <Link
                to={dashboardPath}
                className="flex items-center gap-1.5 rounded-xl bg-aws-500 px-4 py-2.5 text-xs font-extrabold text-navy-950 shadow-glow transition hover:bg-aws-400"
              >
                {user ? 'Open workspace' : 'Explore live demo'} <ArrowRight size={14} />
              </Link>
            </div>
            <button
              type="button"
              className="rounded-lg p-2 text-white sm:hidden"
              onClick={() => setMobileOpen((value) => !value)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </nav>
          {mobileOpen && (
            <div className="mb-4 rounded-2xl border border-white/10 bg-navy-900/95 p-3 sm:hidden">
              {[
                ['How it works', '#how-it-works'],
                ['Matching engine', '#matching'],
                ['Trust & AI', '#trust'],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-bold text-navy-100 hover:bg-white/5"
                >
                  {label}
                </a>
              ))}
              <Link to={dashboardPath} className="btn-primary mt-2 w-full">
                {user ? 'Open workspace' : 'Explore live demo'}
              </Link>
            </div>
          )}

          <div className="grid items-center gap-14 pb-20 pt-12 lg:grid-cols-[1.03fr_.97fr] lg:pb-24 lg:pt-16">
            <div className="animate-fadeUp">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aws-300 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-aws-400" />
                AWS Archathon 2026 · PS-06 · Team ABHEDYA
              </span>
              <h1 className="mt-6 max-w-2xl font-display text-[44px] font-extrabold leading-[1.03] tracking-[-0.035em] text-balance sm:text-[58px] lg:text-[64px]">
                Lost on campus?
                <span className="block bg-gradient-to-r from-aws-300 via-aws-400 to-aws-500 bg-clip-text text-transparent">
                  Reunited by intelligence.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-[15px] font-medium leading-7 text-navy-200">
                FINDORA connects lost reports with found items using multimodal AI — image, text,
                location and time — then keeps every ownership decision in human hands.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to={dashboardPath} className="btn-primary px-6 py-3.5 text-sm">
                  {user ? 'Go to dashboard' : 'Try the live demo'} <ArrowRight size={17} />
                </Link>
                <a
                  href="#how-it-works"
                  className="btn border border-white/15 bg-white/5 px-6 py-3.5 text-sm text-white backdrop-blur hover:bg-white/10"
                >
                  See how matching works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-semibold text-navy-300">
                <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> No AWS account required</span>
                <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> Private claim answers</span>
                <span className="flex items-center gap-1.5"><Check size={13} className="text-emerald-400" /> Admin-approved ownership</span>
              </div>
            </div>

            {/* Product visual */}
            <div className="relative mx-auto w-full max-w-[520px] lg:mx-0">
              <div className="absolute -inset-6 rounded-[38px] bg-gradient-to-br from-aws-500/20 via-transparent to-blue-500/20 blur-2xl" />
              <div className="relative animate-float rounded-[30px] border border-white/10 bg-white/[0.085] p-3 shadow-2xl backdrop-blur-xl">
                <div className="rounded-[22px] bg-[#f8fafc] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-aws-500 p-1.5 text-navy-950"><ScanSearch size={14} /></span>
                      <div>
                        <p className="text-[10px] font-extrabold text-navy-950">Smart Match Found</p>
                        <p className="text-[8px] font-semibold text-slate-400">Multi-signal confidence</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-[8px] font-extrabold text-emerald-700">
                      TOP MATCH
                    </span>
                  </div>

                  <div className="grid grid-cols-[112px_1fr] gap-3">
                    <div className="relative h-[112px] overflow-hidden rounded-2xl bg-navy-900">
                      <img
                        src={samplePhone}
                        alt="Sample phone report"
                        className="h-full w-full object-cover"
                        onError={(event) => { event.currentTarget.style.display = 'none' }}
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[7px] font-extrabold text-white">LOST</span>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-[8px] font-extrabold uppercase tracking-wider text-aws-600">Phone · FOUND</p>
                          <p className="mt-1 text-[11px] font-extrabold leading-4 text-navy-950">Black iPhone in blue case</p>
                        </div>
                        <div className="flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-emerald-500 text-[10px] font-extrabold text-emerald-600">
                          91%
                        </div>
                      </div>
                      <div className="mt-3 space-y-2">
                        <MiniScore icon={ImageIcon} label="Image" value={100} color="bg-emerald-500" />
                        <MiniScore icon={TextSearch} label="Text" value={69} color="bg-aws-500" />
                        <MiniScore icon={MapPin} label="Location" value={100} color="bg-blue-500" />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-xl bg-navy-950 px-3 py-2.5 text-white">
                    <span className="flex items-center gap-2 text-[9px] font-bold">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400"><ShieldCheck size={12} /></span>
                      Ownership still requires admin approval
                    </span>
                    <ChevronRight size={13} className="text-aws-400" />
                  </div>
                </div>
              </div>

              <div className="absolute -left-6 bottom-14 hidden w-[180px] -rotate-3 rounded-2xl border border-white/10 bg-navy-900/90 p-3 shadow-xl backdrop-blur sm:block">
                <p className="flex items-center gap-1.5 text-[9px] font-extrabold text-aws-300"><LockKeyhole size={11} /> Private claim</p>
                <p className="mt-1.5 text-[9px] font-medium leading-4 text-navy-200">
                  “Small scratch near the charging port…” is visible only to you and admins.
                </p>
              </div>

              <div className="absolute -right-4 top-10 hidden items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-[9px] font-bold text-white backdrop-blur sm:flex">
                <Sparkles size={12} className="text-aws-400" /> Top 5 explained matches
              </div>
            </div>
          </div>

          <div className="relative mb-[-48px] grid grid-cols-2 divide-white/10 rounded-t-3xl border border-b-0 border-white/10 bg-white/[0.06] backdrop-blur-xl md:grid-cols-4 md:divide-x">
            {[
              ['40 / 30 / 20 / 10', 'Weighted match signals'],
              ['Top 5', 'Transparent ranked matches'],
              ['Private by design', 'Claim evidence stays hidden'],
              ['Human-in-the-loop', 'Admins approve ownership'],
            ].map(([value, label]) => (
              <div key={label} className="px-5 py-5 text-center">
                <p className="font-display text-lg font-extrabold text-white">{value}</p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-navy-300">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Feature strip ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 lg:px-10">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: BrainCircuit,
              title: 'Multimodal by default',
              copy: 'Every report is vectorised using image and text embeddings, with an honest fallback when CLIP is unavailable.',
              tag: 'AI matching',
            },
            {
              icon: Fingerprint,
              title: 'Ownership with proof',
              copy: 'Students submit hidden identifying details. Admins review evidence, ask verification questions and decide.',
              tag: 'Private claims',
            },
            {
              icon: Zap,
              title: 'Recovery in real time',
              copy: 'Matches recompute on every new report. Status changes and claim decisions push in-app notifications.',
              tag: 'Event-driven',
            },
          ].map((feature) => (
            <div key={feature.title} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:border-aws-200 hover:shadow-soft">
              <div className="flex items-center justify-between">
                <span className="rounded-2xl bg-navy-950 p-3 text-aws-400"><feature.icon size={20} /></span>
                <span className="text-[9px] font-extrabold uppercase tracking-[0.13em] text-slate-300">{feature.tag}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-extrabold text-navy-950">{feature.title}</h3>
              <p className="mt-2 text-[13px] font-medium leading-6 text-slate-500">{feature.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow"><Layers3 size={12} /> From report to reunion</span>
          <h2 className="font-display text-[34px] font-extrabold tracking-tight text-navy-950 sm:text-[42px]">
            Four steps. One accountable recovery workflow.
          </h2>
          <p className="mt-4 text-sm font-medium leading-7 text-slate-500">
            Designed for campus operations where trust matters as much as matching accuracy.
          </p>
        </div>

        <div className="relative mt-14 grid gap-4 lg:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-10 hidden h-px bg-gradient-to-r from-transparent via-aws-200 to-transparent lg:block" />
          {[
            { step: '01', icon: Search, title: 'Report the item', copy: 'Add a photo, category, description, campus location, date and time. AI can help draft the description.' },
            { step: '02', icon: BrainCircuit, title: 'AI finds matches', copy: 'LOST reports are compared only against FOUND reports with four weighted signals. Top five are explained.' },
            { step: '03', icon: LockKeyhole, title: 'Claim privately', copy: 'Submit a specific identifying detail. Your answer is never visible to other students — only admins.' },
            { step: '04', icon: UserCheck, title: 'Admin verifies', copy: 'Campus admin reviews proof, asks targeted questions, approves or rejects, then confirms recovery.' },
          ].map((item) => (
            <div key={item.step} className="relative rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aws-50 text-aws-700 ring-1 ring-aws-100"><item.icon size={21} /></span>
                <span className="font-display text-3xl font-extrabold text-slate-100">{item.step}</span>
              </div>
              <h3 className="mt-6 font-display text-base font-extrabold text-navy-950">{item.title}</h3>
              <p className="mt-2 text-xs font-medium leading-5 text-slate-500">{item.copy}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Matching engine ──────────────────────────────────────────────── */}
      <section id="matching" className="relative overflow-hidden bg-navy-950 py-24 text-white">
        <div className="absolute inset-0 bg-mesh-navy opacity-80" />
        <div className="absolute inset-0 bg-grid-light bg-[size:36px_36px] opacity-30" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aws-300">
              <ScanSearch size={12} /> Explainable AI matching
            </span>
            <h2 className="mt-6 font-display text-[34px] font-extrabold leading-tight tracking-tight text-balance sm:text-[42px]">
              Not a black box. A weighted evidence engine.
            </h2>
            <p className="mt-4 max-w-lg text-sm font-medium leading-7 text-navy-200">
              FINDORA surfaces the top five candidates and exposes every component score. The same
              weights power the ranking, so students and admins can see exactly why an item matched.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {[
                { icon: ImageIcon, label: 'Image similarity', weight: '40%', copy: 'CLIP image embeddings' },
                { icon: TextSearch, label: 'Text similarity', weight: '30%', copy: 'CLIP text or lexical' },
                { icon: MapPin, label: 'Location proximity', weight: '20%', copy: 'Campus-aware matching' },
                { icon: Clock3, label: 'Time proximity', weight: '10%', copy: 'Exponential decay' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur">
                  <div className="flex items-center justify-between">
                    <item.icon size={16} className="text-aws-400" />
                    <span className="font-display text-xl font-extrabold text-aws-400">{item.weight}</span>
                  </div>
                  <p className="mt-3 text-xs font-extrabold">{item.label}</p>
                  <p className="mt-0.5 text-[10px] font-medium text-navy-300">{item.copy}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-xl">
              <div className="rounded-[20px] bg-white p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[9px] font-extrabold uppercase tracking-[0.13em] text-slate-400">Match report · Central Library</p>
                    <h3 className="mt-1 font-display text-lg font-extrabold text-navy-950">Black iPhone 13 ↔ Black Phone</h3>
                  </div>
                  <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 border-emerald-500 bg-emerald-50">
                    <span className="font-display text-lg font-extrabold leading-none text-emerald-700">91%</span>
                    <span className="text-[7px] font-extrabold uppercase tracking-wider text-emerald-500">total</span>
                  </div>
                </div>
                <div className="mt-5 space-y-4">
                  {[
                    { icon: ImageIcon, label: 'Image similarity', weight: '40%', value: 100, color: 'bg-emerald-500' },
                    { icon: TextSearch, label: 'Text similarity', weight: '30%', value: 69, color: 'bg-aws-500' },
                    { icon: MapPin, label: 'Location proximity', weight: '20%', value: 100, color: 'bg-blue-500' },
                    { icon: Clock3, label: 'Time proximity', weight: '10%', value: 98, color: 'bg-violet-500' },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold">
                        <span className="flex items-center gap-1.5 text-slate-500">
                          <row.icon size={12} /> {row.label}
                          <span className="font-semibold text-slate-300">· {row.weight}</span>
                        </span>
                        <span className="text-navy-950">{row.value}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl bg-navy-50 p-3 text-[10px] font-semibold leading-5 text-navy-700">
                  <span className="font-extrabold">Why this match?</span> The reports share a central image signal, matching
                  campus location, and a 2.4-hour time gap. Final score = 0.4(1.00) + 0.3(0.69) + 0.2(1.00) + 0.1(0.98).
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -right-3 rounded-xl bg-aws-500 px-3 py-2 text-[9px] font-extrabold text-navy-950 shadow-glow">
              LOST ↔ FOUND only
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust & AI ───────────────────────────────────────────────────── */}
      <section id="trust" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
          <div>
            <span className="section-eyebrow"><ShieldCheck size={12} /> Trust by architecture</span>
            <h2 className="font-display text-[34px] font-extrabold leading-tight tracking-tight text-navy-950 sm:text-[40px]">
              AI assists. Admins decide. Privacy holds.
            </h2>
            <p className="mt-4 text-sm font-medium leading-7 text-slate-500">
              Every technical decision is made to protect students and preserve accountability.
              Fallback engines are clearly labelled, never disguised as production models.
            </p>
            <div className="mt-7 space-y-3">
              {[
                { icon: UserCheck, title: 'Human ownership approval', copy: 'No machine score can approve a claim.' },
                { icon: LockKeyhole, title: 'Private verification answers', copy: 'Only the claimant and administrators can read them.' },
                { icon: Database, title: 'Local-first, AWS-ready', copy: 'Runs on SQLite with modular adapters for Cognito, S3, Bedrock and more.' },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600"><item.icon size={17} /></span>
                  <div>
                    <p className="text-sm font-extrabold text-navy-950">{item.title}</p>
                    <p className="mt-0.5 text-xs font-medium leading-5 text-slate-500">{item.copy}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] border border-slate-200 bg-[#fbfcfe] p-6 shadow-card sm:p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="rounded-xl bg-navy-950 p-2.5 text-aws-400"><BrainCircuit size={19} /></span>
                <div>
                  <p className="text-sm font-extrabold text-navy-950">Engine transparency</p>
                  <p className="text-[10px] font-semibold text-slate-400">Runtime status shown in-app</p>
                </div>
              </div>
              <span className="badge bg-amber-50 text-amber-700">Local fallback ready</span>
            </div>
            <div className="mt-5 space-y-3">
              {[
                ['Image embeddings', 'CLIP when available', 'Perceptual colour+grid fallback'],
                ['Text embeddings', 'CLIP text encoder', 'Lexical hashing fallback'],
                ['Vector search', 'FAISS IndexFlatIP', 'NumPy exact cosine fallback'],
                ['Object detection', 'YOLO when enabled', 'Labelled heuristic fallback'],
                ['Writing assistant', 'Amazon Bedrock', 'Rule-based templates'],
              ].map(([label, pro, fallback]) => (
                <div key={label} className="grid grid-cols-[1fr_1.2fr_1.2fr] items-center gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                  <span className="text-[11px] font-bold text-navy-950">{label}</span>
                  <span className="flex items-center gap-1 text-[9px] font-semibold text-emerald-600"><BadgeCheck size={11} /> {pro}</span>
                  <span className="text-right text-[9px] font-semibold text-slate-400">{fallback}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl bg-aws-50 p-3.5 text-[10px] font-semibold leading-5 text-aws-800">
              This demo runs with no AWS credentials required. Fallback output is always labelled and
              never represented as CLIP, YOLO or Bedrock.
            </div>
          </div>
        </div>
      </section>

      {/* ── Product preview ──────────────────────────────────────────────── */}
      <section className="border-y border-slate-200 bg-[#fbfcfe] py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow"><Users size={12} /> Built for two sides of recovery</span>
            <h2 className="font-display text-[34px] font-extrabold tracking-tight text-navy-950 sm:text-[42px]">
              A student workspace and an admin control room.
            </h2>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-7">
              <div className="flex items-center justify-between">
                <span className="badge bg-blue-50 text-blue-700">Student experience</span>
                <span className="text-[10px] font-bold text-slate-300">01</span>
              </div>
              <h3 className="mt-5 font-display text-xl font-extrabold text-navy-950">Report. Match. Claim. Track.</h3>
              <div className="mt-5 space-y-2.5">
                {[
                  [Search, 'Search and filter every open report'],
                  [Sparkles, 'See top five matches with score breakdowns'],
                  [ClipboardCheck, 'Track claim status and admin notes'],
                  [BellRing, 'Get notified when new matches appear'],
                ].map(([Icon, text]) => (
                  <div key={text} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <Icon size={14} className="text-aws-600" />
                    <span className="text-xs font-semibold text-slate-600">{text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-navy-950 p-6 text-white shadow-card sm:p-7">
              <div className="flex items-center justify-between">
                <span className="badge bg-aws-500/15 text-aws-300">Admin control room</span>
                <span className="text-[10px] font-bold text-navy-500">02</span>
              </div>
              <h3 className="mt-5 font-display text-xl font-extrabold">Verify. Decide. Confirm recovery.</h3>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[
                  ['12', 'Reports'],
                  ['3', 'Pending'],
                  ['86%', 'Recovered'],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/[0.06] p-3 text-center">
                    <p className="font-display text-lg font-extrabold text-aws-400">{value}</p>
                    <p className="text-[8px] font-bold uppercase tracking-wider text-navy-300">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2.5">
                {[
                  [ShieldCheck, 'Read private proof evidence securely'],
                  [TextSearch, 'Generate verification questions'],
                  [Check, 'Approve or reject claims manually'],
                  [Star, 'Confirm item recovery and close the loop'],
                ].map(([Icon, text]) => (
                  <div key={text} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.045] px-3.5 py-2.5">
                    <Icon size={14} className="text-aws-400" />
                    <span className="text-xs font-semibold text-navy-200">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10">
        <div className="relative overflow-hidden rounded-[32px] bg-navy-950 px-6 py-14 text-center text-white sm:px-12">
          <div className="absolute inset-0 bg-mesh-navy" />
          <div className="absolute inset-0 bg-grid-light bg-[size:32px_32px] opacity-40" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aws-300">
              <Sparkles size={12} /> Ready when you are
            </span>
            <h2 className="mt-5 font-display text-[34px] font-extrabold leading-tight tracking-tight sm:text-[44px]">
              Bring every found item home.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm font-medium leading-7 text-navy-200">
              Explore the seeded live demo with student and admin accounts, or create your own campus account.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to={dashboardPath} className="btn-primary px-6 py-3.5">
                {user ? 'Open your workspace' : 'Launch live demo'} <ArrowRight size={16} />
              </Link>
              <Link to="/register" className="btn border border-white/15 bg-white/5 px-6 py-3.5 text-white hover:bg-white/10">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div>
            <Logo />
            <p className="mt-3 text-[10px] font-semibold text-slate-400">
              AI-powered smart campus lost & found · AWS Archathon 2026 PS-06 · Team ABHEDYA
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[11px] font-bold text-slate-400">
            <a href="#how-it-works" className="hover:text-navy-950">How it works</a>
            <a href="#matching" className="hover:text-navy-950">Matching engine</a>
            <a href="#trust" className="hover:text-navy-950">AI transparency</a>
            <Link to="/login" className="hover:text-navy-950">Sign in</Link>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] text-slate-500">Local-first MVP</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
