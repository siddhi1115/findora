import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AIInsights from './pages/AIInsights'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminClaims from './pages/admin/AdminClaims'
import AdminReports from './pages/admin/AdminReports'
import Browse from './pages/Browse'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import Login from './pages/Login'
import MyClaims from './pages/MyClaims'
import MyReports from './pages/MyReports'
import NewReport from './pages/NewReport'
import NotFound from './pages/NotFound'
import Notifications from './pages/Notifications'
import Register from './pages/Register'
import ReportDetail from './pages/ReportDetail'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

function AdminRoute({ children }) {
  return <ProtectedRoute adminOnly>{children}</ProtectedRoute>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/browse" element={<Browse />} />
              <Route path="/reports/new" element={<NewReport />} />
              <Route path="/reports/:id" element={<ReportDetail />} />
              <Route path="/my-reports" element={<MyReports />} />
              <Route path="/claims" element={<MyClaims />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/ai-insights" element={<AIInsights />} />

              <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/claims" element={<AdminRoute><AdminClaims /></AdminRoute>} />
              <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
            </Route>

            <Route path="/app" element={<Navigate to="/dashboard" replace />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
