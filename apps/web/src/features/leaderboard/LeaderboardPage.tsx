import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { PERIODS, leaderboard, rand, randShort, teamTotals, type Period, type Ranked } from '@shared/insights'
import { useUser } from '../../auth/session'
import { PageHeader } from '../../components/PageHeader'
import { Chips } from '../../components/form'
import { Avatar, Card } from '../../components/ui'
import { SalesLeaderboard } from '../sales/SalesLeaderboard'

const MEDALS = ['#D4A017', '#A8A29E', '#B87333']

export function LeaderboardPage() {
  return useUser().role === 'recruitment' ? <RecruitmentLeaderboard /> : <SalesLeaderboard />
}

function RecruitmentLeaderboard() {
  const currentUser = useUser()
  const [period, setPeriod] = useState<Period>('December')
  const rows = leaderboard(period)
  const totals = teamTotals(period)
  const me = rows.find((r) => r.member.name === currentUser.name)

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Leaderboard" subtitle="Recruitment team, ranked by placement revenue" />
      <div className="mb-4"><Chips options={PERIODS} value={period} onChange={setPeriod} /></div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {me && <Stat label="Your rank" value={`#${me.rank} of ${rows.length}`} tone="#EEF4FF" />}
        {me && <Stat label="Your placements" value={`${me.placements} / ${me.goal}`} tone="#EAF8F2" />}
        <Stat label="Team placements" value={String(totals.placements)} tone="#F3EFFF" />
        <Stat label="Team revenue" value={randShort(totals.revenue)} tone="#F3F9E8" />
      </div>

      <div className="hidden sm:grid grid-cols-3 gap-3 mb-4">
        {rows.slice(0, 3).map((r) => <Podium key={r.member.id} r={r} me={r.member.name === currentUser.name} />)}
      </div>

      <Card>
        <table className="hidden md:table w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11px] text-[#8A877F] border-b border-[#ECEAE6]">
              <th className="font-medium px-5 py-2.5 w-14">#</th>
              <th className="font-medium">Recruiter</th>
              <th className="font-medium text-right">Interviews</th>
              <th className="font-medium text-right">Sent to client</th>
              <th className="font-medium text-right">Placements</th>
              <th className="font-medium pl-6 w-56">Goal</th>
              <th className="font-medium text-right pr-5">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const mine = r.member.name === currentUser.name
              return (
                <tr key={r.member.id} className={`border-b border-[#F3F1ED] last:border-0 ${mine ? 'bg-[#F5F8FF]' : ''}`}>
                  <td className="px-5 py-3 font-semibold">{r.rank}</td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <Avatar initials={r.member.initials} color={r.member.color} />
                      <span className="font-semibold">{r.member.name}{mine && <span className="text-[#1D4ED8] font-medium"> · you</span>}</span>
                    </div>
                  </td>
                  <td className="text-right tabular-nums">{r.interviews}</td>
                  <td className="text-right tabular-nums">{r.submissions}</td>
                  <td className="text-right tabular-nums font-semibold">{r.placements}</td>
                  <td className="pl-6"><GoalBar r={r} /></td>
                  <td className="text-right pr-5 tabular-nums font-semibold">{rand(r.revenue)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <ol className="md:hidden divide-y divide-[#F3F1ED]">
          {rows.map((r) => (
            <li key={r.member.id} className={`px-4 py-3 ${r.member.name === currentUser.name ? 'bg-[#F5F8FF]' : ''}`}>
              <div className="flex items-center gap-3">
                <span className="w-5 text-[13px] font-semibold">{r.rank}</span>
                <Avatar initials={r.member.initials} color={r.member.color} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-semibold truncate">{r.member.name}</div>
                  <div className="text-[11.5px] text-[#8A877F]">{r.placements} {r.placements === 1 ? "placement" : "placements"} · {r.interviews} interviews</div>
                </div>
                <span className="text-[13px] font-semibold tabular-nums">{randShort(r.revenue)}</span>
              </div>
              <div className="mt-2 pl-8"><GoalBar r={r} /></div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: tone }}>
      <div className="text-[12px] text-[#57554F]">{label}</div>
      <div className="text-[22px] font-bold tracking-tight mt-1">{value}</div>
    </div>
  )
}

function Podium({ r, me }: { r: Ranked; me: boolean }) {
  return (
    <Card className={`p-4 flex items-center gap-3 ${me ? 'ring-2 ring-[#1D4ED8]/30' : ''}`}>
      <Trophy size={22} style={{ color: MEDALS[r.rank - 1] }} />
      <Avatar initials={r.member.initials} color={r.member.color} size={40} />
      <div className="min-w-0">
        <div className="text-[13.5px] font-semibold truncate">{r.member.name}{me && <span className="text-[#1D4ED8] font-medium"> · you</span>}</div>
        <div className="text-[12px] text-[#686661]">{r.placements} {r.placements === 1 ? "placement" : "placements"} · {randShort(r.revenue)}</div>
      </div>
    </Card>
  )
}

function GoalBar({ r }: { r: Ranked }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-[#ECEAE6] overflow-hidden">
        <div className="h-full rounded-full bg-[#10B981]" style={{ width: `${r.goalPct}%` }} />
      </div>
      <span className="text-[11.5px] text-[#686661] tabular-nums w-14 text-right">{r.placements}/{r.goal}</span>
    </div>
  )
}
