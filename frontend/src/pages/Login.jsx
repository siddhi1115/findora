import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const demoAccounts = [
  {
    label: 'Student demo',
    email: 'student@findora.edu',
    password: 'Student@123',
    icon: UserRound,
  },
  {
    label: 'Admin demo',
    email: 'admin@findora.edu',
    password: 'Admin@123',
    icon: ShieldCheck,
  },
]

export default function Login() {
  const { login, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />

  const finishLogin = (signedIn) => {
    const destination = location.state?.from || (signedIn.role === 'admin' ? '/admin' : '/dashboard')
    toast.success(`Welcome back, ${signedIn.name.split(' ')[0]}.`)
    navigate(destination, { replace: true })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const signedIn = await login(form)
      finishLogin(signedIn)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const quickLogin = async (account) => {
    setError('')
    setLoading(true)
    setForm({ email: account.email, password: account.password })
    try {
      const signedIn = await login({ email: account.email, password: account.password })
      finishLogin(signedIn)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to report items, review AI-assisted matches and track ownership claims."
    >
      <div className="mb-6 grid grid-cols-2 gap-2">
        {demoAccounts.map((account) => (
          <button
            key={account.email}
            type="button"
            onClick={() => quickLogin(account)}
            disabled={loading}
            className="group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-aws-300 hover:bg-aws-50/40 disabled:opacity-60"
          >
            <span className="rounded-lg bg-slate-100 p-2 text-slate-500 group-hover:bg-aws-100 group-hover:text-aws-700">
              <account.icon size={15} />
            </span>
            <span>
              <span className="block text-[11px] font-extrabold text-navy-950">{account.label}</span>
              <span className="block text-[9px] font-semibold text-slate-400">One-click sign in</span>
            </span>
          </button>
        ))}
      </div>

      <div className="mb-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
          or use your email
        </span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="input-label">
            Campus email
          </label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="you@findora.edu"
              className="input-field pl-10"
            />
          </div>
        </div>
        <div>
          <label htmlFor="password" className="input-label">
            Password
          </label>
          <div className="relative">
            <LockKeyhole size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder="Enter your password"
              className="input-field px-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-navy-950"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3">
          {loading ? <Loader2 size={17} className="animate-spin" /> : null}
          {loading ? 'Signing in…' : 'Sign in to FINDORA'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        New to FINDORA?{' '}
        <Link to="/register" className="font-extrabold text-aws-700 hover:text-aws-600">
          Create a student account
        </Link>
      </p>

      <div className="mt-8 rounded-xl bg-slate-50 p-3.5 text-center text-[10px] font-semibold leading-5 text-slate-400">
        Demo credentials are prefilled by the buttons above. Local demo data is seeded automatically.
      </div>
    </AuthLayout>
  )
}
