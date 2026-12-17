import { useState } from 'react'
import { Pencil, Plus, Trophy } from 'lucide-react'
import { SALES_PERIODS, salesLeaderboard, type BoardEntry, type SalesPeriod } from '@shared/sales'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { BoardEditor } from '../leaderboard/BoardEditor'
import { randShort } from '@shared/insights'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips } from '../../components/form'
import { Avatar, Button, Card } from '../../components/ui'

const MEDALS = ['#D4A017', '#A8A29E', '#B87333']

/** The Sales team, ranked by the value of deals won. */
export function SalesLeaderboard() {
  const { state } = useRecruitment()
  const user = useUser()
  const manage = can(user.role, 'leaderboard.manage')
  const [period, setPeriod] = useState<SalesPeriod>('December')
  const [editing, setEditing] = useState<BoardEntry | 'new' | null>(null)
  const rows = salesLeaderboard(period, state.board)
  const me = rows.find((r) => r.rep.id === state.userId)
  const team = rows.reduce((t, r) => ({ won: t.won + r.won, value: t.value + r.wonValue }), { won: 0, value: 0 })

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Leaderboard" subtitle="Sales team, ranked by the value of deals won"
        actions={manage ? <Button variant="primary" onClick={() => setEditing('new')}><Plus size={15} /> Add person</Button> : undefined} />
      <div className="mb-4"><Chips options={SALES_PERIODS} value={period} onChange={setPeriod} /></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {me && <Stat label="Your rank" value={`#${me.rank} of ${rows.length}`} tone="#EEF4FF" />}
        {me && <Stat label="You won" value={`${randShort(me.wonValue)} · ${me.goalPct}% of goal`} tone="#EAF8F2" />}
        <Stat label="Team deals won" value={String(team.won)} tone="#F3EFFF" />
        <Stat label="Team value won" value={randShort(team.value)} tone="#F3F9E8" />
      </div>
      <div className="hidden sm:grid grid-cols-3 gap-3 mb-4">
        {rows.slice(0, 3).map((r) => (
          <Card key={r.rep.id} className={`p-4 flex items-center gap-3 ${r.rep.id === state.userId ? 'ring-2 ring-[#1D4ED8]/30' : ''}`}>
            <Trophy size={22} style={{ color: MEDALS[r.rank - 1] }} />
            <Avatar initials={r.rep.initials} color={r.rep.color} size={40} />
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold truncate">{r.rep.name}{r.rep.id === state.userId && <span className="text-[#1D4ED8] font-medium"> · you</span>}</div>
              <div className="text-[12px] text-[#686661]">{r.won} won · {randShort(r.wonValue)}</div>
            </div>
          </Card>
        ))}
      </div>
      <Card>
        <ol className="divide-y divide-[#F3F1ED]">
          {rows.map((r) => (
            <li key={r.rep.id} className={`flex flex-col md:flex-row md:items-center gap-3 px-5 py-3 ${r.rep.id === state.userId ? 'bg-[#F5F8FF]' : ''}`}>
              <div className="flex items-center gap-3 md:w-72">
                <span className="w-5 text-[13px] font-semibold">{r.rank}</span>
                <Avatar initials={r.rep.initials} color={r.rep.color} />
                <div><div className="text-[13.5px] font-semibold">{r.rep.name}</div><div className="text-[11.5px] text-[#8A877F]">{r.rep.team}</div></div>
              </div>
              <div className="flex gap-6 text-[12.5px] md:flex-1">
                <span><b className="tabular-nums">{r.calls}</b> calls</span>
                <span><b className="tabular-nums">{r.meetings}</b> meetings</span>
                <span><b className="tabular-nums">{r.won}</b> won</span>
              </div>
              <div className="flex items-center gap-2 md:w-64">
                <div className="flex-1 h-1.5 rounded-full bg-[#ECEAE6] overflow-hidden"><div className="h-full rounded-full bg-[#10B981]" style={{ width: `${r.goalPct}%` }} /></div>
                <span className="text-[11.5px] text-[#686661] tabular-nums w-10 text-right">{r.goalPct}%</span>
              </div>
              <span className="md:w-24 md:text-right text-[13.5px] font-semibold tabular-nums">{randShort(r.wonValue)}</span>
              {manage && (
                <button type="button" onClick={() => setEditing(state.board.find((b) => b.rep.id === r.rep.id) ?? null)} aria-label={`Edit ${r.rep.name}`}
                  className="self-start md:self-auto inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12.5px] font-medium text-[#3D3B37] border border-[#E5E2DC] hover:bg-[#F6F5F2]">
                  <Pencil size={13} /> Edit
                </button>
              )}
            </li>
          ))}
          {rows.length === 0 && <li className="px-5 py-6 text-[13px] text-[#686661]">No one on the board yet.</li>}
        </ol>
      </Card>
      {editing && <BoardEditor entry={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: tone }}>
      <div className="text-[12px] text-[#57554F]">{label}</div>
      <div className="text-[20px] font-bold tracking-tight mt-1">{value}</div>
    </div>
  )
}
