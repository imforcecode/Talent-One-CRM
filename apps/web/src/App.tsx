import { Navigate, Route, Routes } from 'react-router'
import { AppLayout } from './layouts/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { ComingSoon } from './pages/ComingSoon'
import { ALL_PAGES } from './config/navigation'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        {ALL_PAGES.filter((p) => p.path !== '/').map((p) => (
          <Route key={p.path} path={p.path} element={<ComingSoon title={p.label} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
