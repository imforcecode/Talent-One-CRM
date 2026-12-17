import { RequirePermission } from '../../components/RequirePermission'
import { MatchesScreen } from '../../features/matches/MatchesScreen'

/** Candidates, CVs, jobs and interviews are for Recruitment (and Management) only. */
export default function Route() {
  return <RequirePermission permission="candidates.view"><MatchesScreen /></RequirePermission>
}
