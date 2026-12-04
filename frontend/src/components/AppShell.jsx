import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  BookOpenCheck,
  ChevronDown,
  CirclePlus,
  ClipboardCheck,
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { cn } from '../lib/utils'
import Logo from './Logo'
import { Avatar } from './ui'

const studentNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/browse', label: 'Browse reports', icon: Search },
  { to: '/reports/new?type=lost', label: 'Report lost item', icon: CirclePlus },
  { to: '/reports/new?type=found', label: 'Report found item', icon: BookOpenCheck },
  { to: '/my-reports', label: 'My reports', icon: Files },
  { to: '/claims', label: 'My claims', icon: ClipboardCheck },
]

const adminNav = [
  { to: '/admin', label: 'Admin overview', icon: ShieldCheck, end: true },
  { to: '/admin/claims', label: 'Claim review', icon: ClipboardCheck },
  { to: '/admin/reports', label: 'Manage reports', icon: Files },
  { to: '/browse', label: 'Browse all reports', icon: Search },
]

function NavSection({ title, items, onNavigate }) {
  return (
    <div className="mb-5">
      <p className="mb-2 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
        {title}
      </p>
      <nav className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
            >
              <Icon size={17} strokeWidth={2.1} />
              <span className="flex-1">{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}

export default function AppShell() {
  const { user, logout, isAdmin } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState({ unread: 0, items: [] })
  const [systemStatus, setSystemStatus] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMobileOpen(false)
    setProfileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let active = true
    api
      .get('/notifications')
      .then((data) => active && setNotifications(data))
      .catch(() => {})
    api
      .get('/system/status')
      .then((data) => active && setSystemStatus(data))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-6 pt-5">
        <Link to={isAdmin ? '/admin' : '/dashboard'}>
          <Logo />
        </Link>
        <button
          type="button"
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <div className="mx-4 mb-5 rounded-2xl border border-slate-200 bg-white px-3.5 py-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-emerald-700">
            Recovery network live
          </p>
        </div>
        <p className="mt-1.5 text-[11px] font-medium leading-4 text-slate-400">
          {systemStatus?.ai_mode_label || 'Checking AI engine…'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-3">
        {isAdmin ? (
          <>
            <NavSection title="Administration" items={adminNav} />
            <NavSection
              title="Personal"
              items={[
                { to: '/notifications', label: 'Notifications', icon: Bell },
                { to: '/dashboard', label: 'My workspace', icon: UserRound },
              ]}
            />
          </>
        ) : (
          <>
            <NavSection title="Workspace" items={studentNav} />
            <NavSection
              title="Account"
              items={[
                {
                  to: '/notifications',
                  label: `Notifications${notifications.unread ? ` (${notifications.unread})` : ''}`,
                  icon: Bell,
                },
                { to: '/ai-insights', label: 'AI transparency', icon: Sparkles },
              ]}
            />
          </>
        )}
      </div>

      <div className="p-3.5">
        <div className="rounded-2xl bg-navy-950 p-4 text-white">
          <p className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-aws-300">
            <Sparkles size={12} /> Local AI mode
          </p>
          <p className="mt-2 text-xs font-medium leading-5 text-navy-200">
            {systemStatus?.clip_available
              ? 'CLIP embeddings are active for multimodal matching.'
              : 'Honest fallback is active: perceptual image vectors + lexical text matching.'}
          </p>
          <Link
            to="/ai-insights"
            className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-aws-400 hover:text-aws-300"
          >
            View engine status <ChevronDown size={12} className="-rotate-90" />
          </Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] border-r border-slate-200/80 bg-[#fbfcfe] lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/55 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
          <aside className="absolute inset-y-0 left-0 w-[290px] animate-fadeUp bg-[#fbfcfe] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[268px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={21} />
          </button>

          <div className="hidden items-center gap-2 md:flex">
            <span className="rounded-lg bg-aws-50 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-aws-700">
              AWS Archathon 2026
            </span>
            <span className="text-xs font-semibold text-slate-400">PS-06 · Team ABHEDYA</span>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            <Link
              to="/reports/new?type=found"
              className="hidden items-center gap-1.5 rounded-xl bg-aws-500 px-3.5 py-2 text-xs font-extrabold text-navy-950 shadow-sm transition hover:bg-aws-400 sm:flex"
            >
              <CirclePlus size={15} /> Post a report
            </Link>
            <Link
              to="/notifications"
              className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-navy-950"
              aria-label="Notifications"
            >
              <Bell size={19} />
              {notifications.unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-aws-500 px-1 text-[9px] font-extrabold text-navy-950 ring-2 ring-white">
                  {notifications.unread > 9 ? '9+' : notifications.unread}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl p-1.5 pr-2 transition hover:bg-slate-100"
              >
                <Avatar user={user} size="sm" />
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-bold leading-4 text-navy-950">
                    {user?.name?.split(' ')[0]}
                  </span>
                  <span className="block text-[10px] font-semibold capitalize text-slate-400">
                    {user?.role}
                  </span>
                </span>
                <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
              </button>
              {profileOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-10"
                    onClick={() => setProfileOpen(false)}
                    aria-label="Close profile menu"
                  />
                  <div className="absolute right-0 z-20 mt-2 w-60 animate-fadeUp rounded-2xl border border-slate-200 bg-white p-2 shadow-soft">
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <p className="truncate text-sm font-bold text-navy-950">{user?.name}</p>
                      <p className="truncate text-xs text-slate-400">{user?.email}</p>
                    </div>
                    <Link
                      to={isAdmin ? '/admin' : '/dashboard'}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <LayoutDashboard size={15} /> Workspace
                    </Link>
                    <Link
                      to="/notifications"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Bell size={15} /> Notifications
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
