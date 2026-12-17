import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { PERIODS, leaderboard, randShort, teamTotals, type Period } from '@shared/insights'
import { useUser } from '../../auth/session'
import { colors, tones } from '@shared/theme'
import { Avatar, Card, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { SalesLeaderboard } from '../sales/SalesLeaderboard'

const MEDALS = ['#D4A017', '#A8A29E', '#B87333']

export function LeaderboardScreen() {
  return useUser().role === 'recruitment' ? <RecruitmentLeaderboard /> : <SalesLeaderboard />
}

function RecruitmentLeaderboard() {
  const RECRUITER = useUser()
  const [period, setPeriod] = useState<Period>('December')
  const rows = leaderboard(period)
  const totals = teamTotals(period)
  const me = rows.find((r) => r.member.name === RECRUITER.name)

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={ui.subtitle}>Recruitment team, ranked by placement revenue</Text>
      <ChipRow options={PERIODS} value={period} onChange={setPeriod} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        {me && <Stat label="Your rank" value={`#${me.rank} of ${rows.length}`} bg={tones.blue.bg} />}
        {me && <Stat label="Your placements" value={`${me.placements} / ${me.goal}`} bg={tones.teal.bg} />}
        <Stat label="Team placements" value={String(totals.placements)} bg={tones.lavender.bg} />
        <Stat label="Team revenue" value={randShort(totals.revenue)} bg={tones.lime.bg} />
      </View>
      <Card>
        {rows.map((r, i) => {
          const mine = r.member.name === RECRUITER.name
          return (
            <View key={r.member.id} style={[ui.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }, i > 0 && ui.rowDivider, mine && { backgroundColor: '#F5F8FF' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 18, fontSize: 14, fontWeight: '700', color: r.rank <= 3 ? MEDALS[r.rank - 1] : colors.text }}>{r.rank}</Text>
                <Avatar initials={r.member.initials} color={r.member.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{r.member.name}{mine && <Text style={{ color: colors.link, fontWeight: '500' }}> · you</Text>}</Text>
                  <Text style={ui.subtitle}>{r.placements} {r.placements === 1 ? "placement" : "placements"} · {r.interviews} interviews</Text>
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.ink }}>{randShort(r.revenue)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 28 }}>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: '#ECEAE6' }}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.success, width: `${r.goalPct}%` }} />
                </View>
                <Text style={[ui.subtitle, { marginTop: 0 }]}>{r.placements}/{r.goal}</Text>
              </View>
            </View>
          )
        })}
      </Card>
    </ScrollView>
  )
}

function Stat({ label, value, bg }: { label: string; value: string; bg: string }) {
  return (
    <View style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: bg, borderRadius: 18, padding: 14 }}>
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontSize: 21, fontWeight: '700', color: colors.ink, marginTop: 4 }}>{value}</Text>
    </View>
  )
}
