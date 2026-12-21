import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { ALL_PAGES } from './config/navigation'
import { AppLayout } from './layouts/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { ComingSoon } from './pages/ComingSoon'
import { CandidatesPage } from './features/candidates/CandidatesPage'
import { CandidateProfilePage } from './features/candidates/CandidateProfilePage'
import { JobsPage } from './features/jobs/JobsPage'
import { JobDetailPage } from './features/jobs/JobDetailPage'
import { MatchesPage } from './features/matches/MatchesPage'
import { MailPage } from './features/mail/MailPage'
import { CalendarPage } from './features/calendar/CalendarPage'
import { InterviewsPage } from './features/interviews/InterviewsPage'
import { InterviewDetailPage } from './features/interviews/InterviewDetailPage'
import { CallsPage } from './features/calls/CallsPage'
import { CallDetailPage } from './features/calls/CallDetailPage'
import { HelpersPage } from './features/helpers/HelpersPage'
import { LeaderboardPage } from './features/leaderboard/LeaderboardPage'
import { CallWindow } from './pages/CallWindow'
import { LeadsPage } from './features/sales/LeadsPage'
import { LeadDetailPage } from './features/sales/LeadDetailPage'
import { ClientsPage } from './features/sales/ClientsPage'
import { ClientDetailPage } from './features/sales/ClientDetailPage'
import { CampaignsPage } from './features/sales/CampaignsPage'
import { SignInPage } from './pages/SignInPage'
import { AccountPage } from './pages/AccountPage'
import { RequireAuth, SessionProvider } from './auth/session'
import { HiringPage } from './features/hiring/HiringPage'
import { ReportsPage } from './features/hiring/ReportsPage'
import { ProposalsPage } from './features/sla/ProposalsPage'
import { RequirePermission } from './auth/RequirePermission'
import { RequireNav } from './auth/RequireNav'
import { SecurityPage } from './features/admin/SecurityPage'
import { TicketsPage } from './features/admin/TicketsPage'
import { UsersPage } from './features/admin/UsersPage'
import { PermissionsPage } from './features/admin/PermissionsPage'
import { AuditPage } from './features/admin/AuditPage'
import { SupportPage } from './features/support/SupportPage'
import { CallRecordsPage } from './features/callrecords/CallRecordsPage'

const recruitmentOnly = (page: ReactNode) => <RequirePermission permission="candidates.view">{page}</RequirePermission>

// Pages that are built. Everything else in the menu shows "coming next".
const BUILT: Record<string, ReactNode> = {
  '/candidates': recruitmentOnly(<CandidatesPage />),
  '/jobs': recruitmentOnly(<JobsPage />),
  '/matches': recruitmentOnly(<MatchesPage />),
  '/inbox': <MailPage />,
  '/calendar': <CalendarPage />,
  '/interviews': recruitmentOnly(<InterviewsPage />),
  '/calls': <CallsPage />,
  '/helpers': <HelpersPage />,
  '/leaderboard': <LeaderboardPage />,
  '/leads': <LeadsPage />,
  '/clients': <ClientsPage />,
  '/campaigns': <CampaignsPage />,
  '/hiring': <RequirePermission permission="signals.view"><HiringPage /></RequirePermission>,
  '/proposals': <ProposalsPage />,
  '/reports': <RequirePermission permission="signals.view"><ReportsPage /></RequirePermission>,
  '/security': <RequirePermission permission="admin.manage"><SecurityPage /></RequirePermission>,
  '/tickets': <RequirePermission permission="tickets.manage"><TicketsPage /></RequirePermission>,
  '/admin/users': <RequirePermission permission="admin.manage"><UsersPage /></RequirePermission>,
  '/admin/permissions': <RequirePermission permission="admin.manage"><PermissionsPage /></RequirePermission>,
  '/admin/audit': <RequirePermission permission="admin.manage"><AuditPage /></RequirePermission>,
  '/support': <SupportPage />,
  '/call-records': <RequirePermission permission="calls.records"><CallRecordsPage /></RequirePermission>,
}

export default function App() {
  return (
    <SessionProvider>
    <Routes>
      <Route path="/signin" element={<SignInPage />} />
      {/* A call's own window: no menus, so it stays small beside the CRM. */}
      <Route path="/call" element={<RequireAuth><CallWindow /></RequireAuth>} />
      <Route element={<RequireAuth><RequireNav><AppLayout /></RequireNav></RequireAuth>}>
        <Route index element={<Dashboard />} />
        {ALL_PAGES.filter((p) => p.path !== '/').map((p) => (
          <Route key={p.path} path={p.path} element={BUILT[p.path] ?? <ComingSoon title={p.label} />} />
        ))}
        <Route path="/candidates/:id" element={recruitmentOnly(<CandidateProfilePage />)} />
        <Route path="/jobs/:id" element={recruitmentOnly(<JobDetailPage />)} />
        <Route path="/interviews/:id" element={recruitmentOnly(<InterviewDetailPage />)} />
        <Route path="/calls/:id" element={<CallDetailPage />} />
        <Route path="/leads/:id" element={<LeadDetailPage />} />
        <Route path="/clients/:id" element={<ClientDetailPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    </SessionProvider>
  )
}
