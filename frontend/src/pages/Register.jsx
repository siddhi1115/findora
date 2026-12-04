import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const initial = {
  name: '',
  email: '',
  password: '',
  student_id: '',
  department: '',
  phone: '',
}

export default function Register() {
  const { register, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const created = await register({
        ...form,
        student_id: form.student_id || null,
        department: form.department || null,
        phone: form.phone || null,
      })
      toast.success('Your FINDORA account is ready.')
      navigate('/dashboard', { replace: true })
      return created
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Join your campus network"
      subtitle="Create a student account to report items, find matches and submit private ownership claims."
    >
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="input-label">
            Full name
          </label>
          <input
            id="name"
            required
            minLength={2}
            value={form.name}
            onChange={update('name')}
            className="input-field"
            placeholder="Aarav Sharma"
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="email" className="input-label">
            Campus email
          </label>
          <input
            id="email"
            type="email"
            required
            value={form.email}
            onChange={update('email')}
            className="input-field"
            placeholder="you@findora.edu"
            autoComplete="email"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="student_id" className="input-label">
              Student ID <span className="font-medium normal-case tracking-normal text-slate-300">(optional)</span>
            </label>
            <input
              id="student_id"
              value={form.student_id}
              onChange={update('student_id')}
              className="input-field"
              placeholder="CSE2026001"
            />
          </div>
          <div>
            <label htmlFor="department" className="input-label">
              Department
            </label>
            <input
              id="department"
              value={form.department}
              onChange={update('department')}
              className="input-field"
              placeholder="Computer Science"
            />
          </div>
        </div>
        <div>
          <label htmlFor="phone" className="input-label">
            Contact phone <span className="font-medium normal-case tracking-normal text-slate-300">(optional)</span>
          </label>
          <input
            id="phone"
            value={form.phone}
            onChange={update('phone')}
            className="input-field"
            placeholder="+91 98765 43210"
            autoComplete="tel"
          />
        </div>
        <div>
          <label htmlFor="password" className="input-label">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={form.password}
              onChange={update('password')}
              className="input-field pr-10"
              placeholder="At least 6 characters"
              autoComplete="new-password"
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
          {loading && <Loader2 size={17} className="animate-spin" />}
          {loading ? 'Creating account…' : 'Create student account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-extrabold text-aws-700 hover:text-aws-600">
          Sign in
        </Link>
      </p>
      <p className="mt-5 text-center text-[10px] font-medium leading-4 text-slate-400">
        By creating an account you agree to use FINDORA responsibly. Ownership is verified by campus
        administrators, never by AI.
      </p>
    </AuthLayout>
  )
}
