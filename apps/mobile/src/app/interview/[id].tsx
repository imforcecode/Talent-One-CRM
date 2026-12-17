import { RequirePermission } from '../../components/RequirePermission'
import { InterviewScreen } from '../../features/interviews/InterviewScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><InterviewScreen /></RequirePermission>
}
