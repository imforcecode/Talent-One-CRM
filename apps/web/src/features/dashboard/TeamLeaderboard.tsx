import { Link } from 'react-router'
import type { LeaderboardEntry } from '@shared/types'
import { Card, CardHeader } from '../../components/ui'

export function TeamLeaderboard({ entries, me }: { entries: LeaderboardEntry[]; me: string }) {
  return (
    <Card>
      <CardHeader title="Leaderboard · December" action={<Link to="/leaderboard" className="text-[12px] text-[#1D4ED8] font-medium">Full board</Link>} />
      <ol className="px-3 pb-3">
        {entries.map((e, i) => (
          <li key={e.id} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${e.name === me ? 'bg-[#EEF4FF]' : ''}`}>
            <span className="w-6 h-6 rounded-full border border-[#E3E0DA] bg-white grid place-items-center text-[11px] font-semibold">{i + 1}</span>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium truncate">{e.name}{e.name === me && <span className="text-[#1D4ED8]"> · you</span>}</div>
              <div className="text-[11px] text-[#8A877F]">{e.placements} placements</div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums">{e.revenue}</span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
