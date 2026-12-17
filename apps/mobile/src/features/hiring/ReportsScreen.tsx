import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { scoutReport, scoutReportKpis, scoutTrend } from '@shared/scout-report'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Card, SectionHeader, styles as ui } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineChart } from '../dashboard/PipelineChart'
import { CompanyTile, StagePill } from '../sales/bits'


/** HR's reports: from posts found online to clients won. */
export function ReportsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const r = scoutReport(state)
  const maxFound = Math.max(...r.bySource.map((x) => x.found), 1)
  const maxReason = Math.max(...r.dismissReasons.map((x) => x.count), 1)

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={ui.subtitle}>Job post scout: from posts found online to clients won.</Text>
      <KpiCards kpis={scoutReportKpis(r)} />

      <View style={s.section}>
        <SectionHeader title="Scout activity, last 8 full weeks" />
        <Card style={{ padding: 16 }}><PipelineChart trend={scoutTrend()} /></Card>
      </View>

      <View style={s.section}>
        <SectionHeader title="Where the work comes from" />
        <Card>
          {r.bySource.map((x, i) => (
            <View key={x.source} style={[ui.row, { flexDirection: 'column', alignItems: 'stretch', gap: 6 }, i > 0 && ui.rowDivider]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={ui.title}>{x.source}</Text>
                <Text style={s.num}>{x.handRate}% handed</Text>
              </View>
              <View style={s.track}><View style={[s.bar, { width: `${(x.found / maxFound) * 100}%`, backgroundColor: '#257de0' }]} /></View>
              <Text style={[ui.subtitle, { marginTop: 0 }]}>{x.found} found · {x.contacted} contacted · {x.handed} handed · {x.won} won</Text>
            </View>
          ))}
        </Card>
      </View>

      <View style={s.section}>
        <SectionHeader title="What happened to your handoffs" action="Leads" onAction={() => router.push('/leads')} />
        <Card>
          {r.handoffs.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No handoffs yet.</Text>}
          {r.handoffs.map((h, i) => (
            <Pressable key={h.lead.id} onPress={() => router.push(`/lead/${h.lead.id}`)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
              <CompanyTile name={h.lead.company} size={34} />
              <View style={{ flex: 1 }}>
                <Text style={ui.title} numberOfLines={1}>{h.lead.company}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{h.value} · with {h.owner}</Text>
              </View>
              <StagePill stage={h.lead.stage} />
            </Pressable>
          ))}
        </Card>
      </View>

      <View style={s.section}>
        <SectionHeader title="Sectors hiring now" />
        <Card>
          {r.bySector.map((x, i) => (
            <View key={x.sector} style={[ui.row, i > 0 && ui.rowDivider]}>
              <Text style={[ui.title, { flex: 1, fontWeight: '500' }]} numberOfLines={1}>{x.sector}</Text>
              <Text style={s.num}>{x.people} people</Text>
            </View>
          ))}
        </Card>
      </View>

      <View style={s.section}>
        <SectionHeader title="Why posts were passed on" />
        <Card style={{ padding: 16, gap: 12 }}>
          {r.dismissReasons.map((x) => (
            <View key={x.reason} style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 13, color: colors.ink }}>{x.reason}</Text>
                <Text style={s.num}>{x.count}</Text>
              </View>
              <View style={s.track}><View style={[s.bar, { width: `${(x.count / maxReason) * 100}%`, backgroundColor: colors.textMuted }]} /></View>
            </View>
          ))}
          <Text style={[ui.subtitle, { marginTop: 0 }]}>The scout learns from these and stops showing similar posts.</Text>
        </Card>
      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  section: { marginTop: 22 },
  num: { fontSize: 12.5, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, backgroundColor: '#ECEAE6', overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
})
