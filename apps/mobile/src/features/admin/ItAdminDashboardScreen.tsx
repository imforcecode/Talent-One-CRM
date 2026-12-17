import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { SECURITY_AGENTS } from '@shared/security-data'
import { TICKET_STATUS_LABEL, TICKET_STATUS_TONE, agentStatus, filterAlerts, filterAudit, filterTickets, securityKpis, threatLevel, whenLabel } from '@shared/security'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { HomeTopBar } from '../dashboard/HomeTopBar'
import { dashStyles as s } from '../sales/SalesDashboardScreen'
import { AGENT_ICONS, SeverityDot, SeverityPill } from './bits'

const THREAT = { red: '#DC2626', amber: '#EA580C', green: '#10B981' }

/** IT Admin's home: the control room. */
export function ItAdminDashboardScreen() {
  const router = useRouter()
  const user = useUser()
  const { state } = useRecruitment()
  const threat = threatLevel(state.alerts)
  const alerts = filterAlerts(state.alerts, 'Needs attention').slice(0, 4)
  const tickets = filterTickets(state.tickets, 'Open').slice(0, 3)
  const audit = filterAudit(state.audit, '', 'All').slice(0, 4)

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <HomeTopBar />
        <View style={{ marginTop: 18 }}>
          <Text style={s.h1}>{greeting()}, {firstName(user)}</Text>
          <Text style={s.muted}>{longDate()}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: THREAT[threat.tone] }} />
            <Text style={s.muted}>Control room · threat level <Text style={{ fontWeight: '700', color: colors.ink }}>{threat.label}</Text></Text>
          </View>
        </View>

        <KpiCards kpis={securityKpis(state)} />

        <View style={s.section}>
          <SectionHeader title="Needs attention" action="Security" onAction={() => router.push('/security')} />
          <Card>
            {alerts.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>All clear.</Text>}
            {alerts.map((a, i) => (
              <Pressable key={a.id} onPress={() => router.push({ pathname: '/security', params: { alert: a.id } })} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
                <SeverityDot s={a.severity} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{a.title}</Text>
                  <Text style={ui.subtitle} numberOfLines={2}>{a.summary}</Text>
                </View>
                <SeverityPill s={a.severity} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Open tickets" action="All" onAction={() => router.push('/tickets')} />
          <Card>
            {tickets.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No open tickets.</Text>}
            {tickets.map((t, i) => (
              <Pressable key={t.id} onPress={() => router.push(`/ticket/${t.id}`)} style={[ui.row, i > 0 && ui.rowDivider]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>#{t.number} {t.subject}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{t.from.name} · {whenLabel(t.createdAt, TODAY)}</Text>
                </View>
                <Pill label={TICKET_STATUS_LABEL[t.status]} tone={TICKET_STATUS_TONE[t.status]} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="AI security agents" action="Manage" onAction={() => router.push('/security')} />
          <Card>
            {SECURITY_AGENTS.map((g, i) => {
              const st = agentStatus(state.alerts, g.id)
              const on = state.agentsOn[g.id]
              return (
                <View key={g.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                  <Feather name={AGENT_ICONS[g.icon]} size={16} color={colors.text} />
                  <Text style={[ui.title, { flex: 1 }]} numberOfLines={1}>{g.name}</Text>
                  {!on ? <Pill label="Off" tone="red" /> : st.worst ? <SeverityPill s={st.worst} /> : <Pill label="OK" tone="green" />}
                </View>
              )
            })}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Latest activity" action="Audit log" onAction={() => router.push('/audit')} />
          <Card>
            {audit.map((e, i) => (
              <View key={e.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{e.actor} · {e.action}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{e.target} · {whenLabel(e.at, TODAY)}</Text>
                </View>
                {e.level === 'warning' && <Pill label="Check" tone="amber" />}
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
