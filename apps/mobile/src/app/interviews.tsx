import { RequirePermission } from '../components/RequirePermission'
import { InterviewsScreen } from '../features/interviews/InterviewsScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><InterviewsScreen /></RequirePermission>
}
