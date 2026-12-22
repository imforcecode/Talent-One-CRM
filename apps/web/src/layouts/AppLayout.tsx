import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { Sidebar } from '../components/Sidebar'
import { TopBar } from '../components/TopBar'
import { BottomNav } from '../components/BottomNav'
import { ToastProvider, useToast } from '../components/Toast'
import { ROLE_LABELS } from '../config/navigation'
import { useUser } from '../auth/session'
import { RecruitmentProvider } from '../state/recruitment'
import { CallLogListener } from '../calls/CallLogListener'
import { LiveSignals } from '../features/hiring/LiveSignals'

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <ToastProvider>
      <RecruitmentProvider>
      <DeniedNotice />
      <CallLogListener />
      <LiveSignals />
      <div className="flex h-dvh overflow-hidden">
        {/* Fixed sidebar on large screens */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Slide-in menu on tablets and phones */}
        {menuOpen && (
          <div className="lg:hidden fixed inset-0 z-40">
            <div className="absolute inset-0 bg-[#141413]/40" onClick={() => setMenuOpen(false)} />
            <div className="absolute inset-y-0 left-0 shadow-xl">
              <Sidebar onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <TopBar onMenu={() => setMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6">
            <Outlet />
          </main>
        </div>

        <BottomNav onMore={() => setMenuOpen(true)} />
      </div>
      </RecruitmentProvider>
    </ToastProvider>
  )
}

/** Says why someone landed on the dashboard after opening a page their department can't see. */
function DeniedNotice() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const { role } = useUser()
  const denied = !!(state as { denied?: boolean } | null)?.denied
  useEffect(() => {
    if (!denied) return
    toast(`That page isn't open to ${ROLE_LABELS[role]}, so you're back on your dashboard.`, 'warn')
    navigate('.', { replace: true, state: null })
  }, [denied, role, toast, navigate])
  return null
}
