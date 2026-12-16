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

// Pages that are built. Everything else in the menu shows "coming next".
const BUILT: Record<string, ReactNode> = {
  '/candidates': <CandidatesPage />,
  '/jobs': <JobsPage />,
  '/matches': <MatchesPage />,
  '/inbox': <MailPage />,
  '/calendar': <CalendarPage />,
  '/interviews': <InterviewsPage />,
  '/calls': <CallsPage />,
  '/helpers': <HelpersPage />,
  '/leaderboard': <LeaderboardPage />,
}

export default function App() {
  return (
    <Routes>
      {/* A call's own window: no menus, so it stays small beside the CRM. */}
      <Route path="/call" element={<CallWindow />} />
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        {ALL_PAGES.filter((p) => p.path !== '/').map((p) => (
          <Route key={p.path} path={p.path} element={BUILT[p.path] ?? <ComingSoon title={p.label} />} />
        ))}
        <Route path="/candidates/:id" element={<CandidateProfilePage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/interviews/:id" element={<InterviewDetailPage />} />
        <Route path="/calls/:id" element={<CallDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
