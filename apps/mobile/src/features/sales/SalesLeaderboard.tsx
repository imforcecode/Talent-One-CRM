import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { randShort } from '@shared/insights'
import { SALES_PERIODS, salesLeaderboard, type SalesPeriod } from '@shared/sales'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Avatar, Card, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'

const MEDALS = ['#D4A017', '#A8A29E', '#B87333']

export function SalesLeaderboard() {
  const { state } = useRecruitment()
  const [period, setPeriod] = useState<SalesPeriod>('December')
  const rows = salesLeaderboard(period)
  const me = rows.find((r) => r.rep.id === state.userId)
  const team = rows.reduce((n, r) => ({ won: n.won + r.won, value: n.value + r.wonValue }), { won: 0, value: 0 })

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={ui.subtitle}>Sales team, ranked by value of deals won</Text>
      <ChipRow options={SALES_PERIODS} value={period} onChange={setPeriod} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        {me && <Stat label="Your rank" value={`#${me.rank} of ${rows.length}`} bg={tones.blue.bg} />}
        {me && <Stat label="Your goal" value={`${me.goalPct}%`} bg={tones.teal.bg} />}
        <Stat label="Team deals won" value={String(team.won)} bg={tones.lavender.bg} />
        <Stat label="Team value won" value={randShort(team.value)} bg={tones.lime.bg} />
      </View>
      <Card>
        {rows.map((r, i) => {
          const mine = r.rep.id === state.userId
          return (
            <View key={r.rep.id} style={[ui.row, { flexDirection: 'column', alignItems: 'stretch', gap: 8 }, i > 0 && ui.rowDivider, mine && { backgroundColor: '#F5F8FF' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 18, fontSize: 14, fontWeight: '700', color: r.rank <= 3 ? MEDALS[r.rank - 1] : colors.text }}>{r.rank}</Text>
                <Avatar initials={r.rep.initials} color={r.rep.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{r.rep.name}{mine && <Text style={{ color: colors.link, fontWeight: '500' }}> · you</Text>}</Text>
                  <Text style={ui.subtitle}>{r.won} won · {r.calls} calls · {r.meetings} meetings</Text>
                </View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.ink }}>{randShort(r.wonValue)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 28 }}>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: '#ECEAE6' }}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.success, width: `${r.goalPct}%` }} />
                </View>
                <Text style={[ui.subtitle, { marginTop: 0 }]}>{r.goalPct}% of goal</Text>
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
