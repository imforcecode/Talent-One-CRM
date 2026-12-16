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

// Pages that are built. Everything else in the menu shows "coming next".
const BUILT: Record<string, ReactNode> = {
  '/candidates': <CandidatesPage />,
  '/jobs': <JobsPage />,
  '/matches': <MatchesPage />,
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        {ALL_PAGES.filter((p) => p.path !== '/').map((p) => (
          <Route key={p.path} path={p.path} element={BUILT[p.path] ?? <ComingSoon title={p.label} />} />
        ))}
        <Route path="/candidates/:id" element={<CandidateProfilePage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
