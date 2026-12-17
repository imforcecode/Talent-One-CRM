import { RequirePermission } from '../../components/RequirePermission'
import { CandidatesScreen } from '../../features/candidates/CandidatesScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><CandidatesScreen /></RequirePermission>
}
