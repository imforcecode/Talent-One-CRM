import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { managementKpis } from '@shared/management'
import { getSalesTrend, randCompact, salesLeaderboard } from '@shared/sales'
import { randShort } from '@shared/insights'
import { SLA_STATUS_LABEL, SLA_STATUS_TONE, estimatedFees, policyFlags, slaInbox } from '@shared/sla'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Avatar, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineChart } from '../dashboard/PipelineChart'
import { HomeTopBar } from '../dashboard/HomeTopBar'
import { dashStyles as s } from '../sales/SalesDashboardScreen'
import { CompanyTile } from '../sales/bits'

/** Management's home: the team's sales, approvals and companies hiring. No candidates. */
export function ManagementDashboardScreen() {
  const router = useRouter()
  const user = useUser()
  const { state } = useRecruitment()
  const waiting = slaInbox(state, user.role, user.name)

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <HomeTopBar />
        <View style={{ marginTop: 18 }}>
          <Text style={s.h1}>{greeting()}, {firstName(user)}</Text>
          <Text style={s.muted}>{longDate()}</Text>
          <Text style={s.muted}>{waiting.length} {waiting.length === 1 ? 'proposal' : 'proposals'} waiting for your approval</Text>
        </View>

        <KpiCards kpis={managementKpis(state, TODAY, user.name)} />

        <View style={s.section}>
          <SectionHeader title="Waiting for your approval" action="All" onAction={() => router.push('/proposals')} />
          <Card>
            {waiting.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing waiting. You’re up to date.</Text>}
            {waiting.map((p, i) => (
              <Pressable key={p.id} onPress={() => router.push(`/lead/${p.leadId}`)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
                <CompanyTile name={p.company} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{p.company}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>From {p.createdBy} · {p.terms.feePct}% fee · {randCompact(estimatedFees(p.terms))} est.</Text>
                  {policyFlags(p.terms).length > 0 && <Text style={{ fontSize: 12, color: '#C2410C', marginTop: 2 }}>Outside policy</Text>}
                </View>
                <Pill label={SLA_STATUS_LABEL[p.status]} tone={SLA_STATUS_TONE[p.status]} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Sales activity, last 8 weeks" action="Leads" onAction={() => router.push('/leads')} />
          <Card style={{ padding: 16 }}>
            <PipelineChart trend={getSalesTrend()} />
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Sales leaderboard · December" action="Full board" onAction={() => router.push('/leaderboard')} />
          <Card>
            {salesLeaderboard('December', state.board).map((r, i) => (
              <View key={r.rep.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Text style={s.rank}>{r.rank}</Text>
                <Avatar initials={r.rep.initials} color={r.rep.color} size={32} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{r.rep.name}</Text>
                  <Text style={ui.subtitle}>{r.won} won · {r.calls} calls</Text>
                </View>
                <Text style={[ui.title, { fontVariant: ['tabular-nums'] }]}>{randShort(r.wonValue)}</Text>
              </View>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="HR’s work" action="Reports" onAction={() => router.push('/reports')} />
          <Pressable onPress={() => router.push('/hiring')}>
            <Card style={[ui.row, { gap: 12 }]}>
              <Feather name="radio" size={18} color={tones.lavender.fg} />
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>Companies hiring</Text>
                <Text style={ui.subtitle}>What the scout found, and what HR handed to Sales</Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.placeholder} />
            </Card>
          </Pressable>
        </View>

        <View style={[s.section, { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: tones.blue.bg }]}>
          <Feather name="lock" size={15} color={tones.blue.fg} style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: tones.blue.fg }}>
            Candidates, CVs, jobs and interviews stay with Recruitment.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
