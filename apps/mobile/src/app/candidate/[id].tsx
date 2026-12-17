import { RequirePermission } from '../../components/RequirePermission'
import { CandidateScreen } from '../../features/candidates/CandidateScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><CandidateScreen /></RequirePermission>
}
