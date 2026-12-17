import { Redirect } from 'expo-router'
import { useSession } from '../auth/session'
import { LeaderboardScreen } from '../features/leaderboard/LeaderboardScreen'

/** Recruitment and Sales have leaderboards; HR and IT don't. */
export default function Leaderboard() {
  const { user, ready } = useSession()
  if (!ready || !user) return null
  return ['recruitment', 'sales', 'management'].includes(user.role) ? <LeaderboardScreen /> : <Redirect href="/" />
}
