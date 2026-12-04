import { Link } from 'react-router-dom'
import { ArrowLeft, BrainCircuit, ScanSearch, ShieldCheck, Sparkles } from 'lucide-react'
import Logo from './Logo'

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.02fr_1fr]">
      <section className="relative hidden min-h-screen overflow-hidden bg-navy-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute inset-0 bg-mesh-navy" />
        <div className="absolute inset-0 bg-grid-light bg-[size:34px_34px] opacity-60" />
        <div className="absolute -right-24 top-24 h-72 w-72 rounded-full bg-aws-500/20 blur-3xl" />
        <div className="absolute -bottom-20 left-8 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative">
          <Link to="/">
            <Logo dark />
          </Link>
        </div>

        <div className="relative max-w-lg py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-aws-300">
            <Sparkles size={12} /> AI-powered campus recovery
          </span>
          <h2 className="mt-6 font-display text-[42px] font-extrabold leading-[1.08] tracking-tight text-balance">
            Lost something? Findora finds the signal in the noise.
          </h2>
          <p className="mt-5 max-w-md text-sm font-medium leading-7 text-navy-200">
            Multimodal matching compares lost and found reports across images, descriptions,
            campus locations and time — then keeps ownership decisions human.
          </p>

          <div className="mt-9 grid gap-3 sm:grid-cols-2">
            {[
              { icon: BrainCircuit, title: 'Multi-signal AI', copy: '40/30/20/10 weighted matching' },
              { icon: ShieldCheck, title: 'Private claims', copy: 'Answers visible only to admins' },
              { icon: ScanSearch, title: 'Top 5 matches', copy: 'Transparent component scores' },
              { icon: Sparkles, title: 'Human approval', copy: 'AI never grants ownership' },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur">
                <item.icon size={18} className="text-aws-400" />
                <p className="mt-3 text-xs font-extrabold">{item.title}</p>
                <p className="mt-1 text-[11px] leading-4 text-navy-300">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-navy-400">
            AWS Archathon 2026 · PS-06
          </p>
          <p className="text-[10px] font-bold text-navy-300">Team ABHEDYA</p>
        </div>
      </section>

      <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <Link
          to="/"
          className="absolute left-5 top-5 flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-950 sm:left-8"
        >
          <ArrowLeft size={14} /> Back to home
        </Link>
        <div className="w-full max-w-[420px] animate-fadeUp pt-8">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h1 className="font-display text-[30px] font-extrabold tracking-tight text-navy-950">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </section>
    </div>
  )
}
