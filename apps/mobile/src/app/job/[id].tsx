import { RequirePermission } from '../../components/RequirePermission'
import { JobScreen } from '../../features/jobs/JobScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><JobScreen /></RequirePermission>
}
