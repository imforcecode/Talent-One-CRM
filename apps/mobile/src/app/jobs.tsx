import { RequirePermission } from '../components/RequirePermission'
import { JobsScreen } from '../features/jobs/JobsScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><JobsScreen /></RequirePermission>
}
