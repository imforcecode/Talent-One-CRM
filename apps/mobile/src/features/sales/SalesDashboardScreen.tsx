import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { eventsOn, replyDrafts } from '@shared/recruitment'
import { filterLeads, getSalesTrend, salesKpis, salesLeaderboard } from '@shared/sales'
import { randShort } from '@shared/insights'
import { unreadCount } from '@shared/notifications'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Avatar, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineChart } from '../dashboard/PipelineChart'
import { CompanyTile, NextStepLine, StagePill } from './bits'

export function SalesDashboardScreen() {
  const router = useRouter()
  const user = useUser()
  const { state } = useRecruitment()
  const unread = unreadCount(state, TODAY, user.role)
  const nextSteps = filterLeads(state.leads, { view: 'My leads', query: '', me: state.userId, today: TODAY }).filter((l) => l.nextStep).slice(0, 5)
  const today = eventsOn(state, TODAY)
  const replies = replyDrafts(state, TODAY)
  const due = nextSteps.filter((l) => l.nextDue && l.nextDue <= TODAY).length

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.topBar}>
          <View style={s.logo}><Feather name="target" size={18} color="#fff" /></View>
          <Text style={s.brand}>Talent One</Text>
          <View style={{ flex: 1 }} />
          <Pressable style={s.iconButton} accessibilityLabel="Search" onPress={() => router.push('/search')}>
            <Feather name="search" size={17} color={colors.text} />
          </Pressable>
          <Pressable style={s.iconButton} accessibilityLabel={`Notifications, ${unread} new`} onPress={() => router.push('/notifications')}>
            <Feather name="bell" size={17} color={colors.text} />
            {unread > 0 && <View style={s.badge}><Text style={s.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
          </Pressable>
          <Pressable onPress={() => router.push('/account')} accessibilityLabel="My account" hitSlop={4}>
            <Avatar initials={user.initials} color={user.color} />
          </Pressable>
        </View>

        <View style={{ marginTop: 18 }}>
          <Text style={s.h1}>{greeting()}, {firstName(user)}</Text>
          <Text style={s.muted}>{longDate()}</Text>
          <Text style={s.muted}>{today.length} {today.length === 1 ? 'meeting' : 'meetings'} today · {due} follow-ups due</Text>
        </View>

        <KpiCards kpis={salesKpis(state, state.userId, TODAY)} />

        <View style={s.section}>
          <SectionHeader title="Next steps" action="All leads" onAction={() => router.push('/leads')} />
          <Card>
            {nextSteps.map((l, i) => (
              <Pressable key={l.id} onPress={() => router.push(`/lead/${l.id}`)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
                <CompanyTile name={l.company} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{l.company}</Text>
                  <NextStepLine lead={l} />
                </View>
                <StagePill stage={l.stage} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Today" action="Calendar" onAction={() => router.push('/calendar')} />
          <Card>
            {today.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing booked today.</Text>}
            {today.map((e, i) => {
              const link = e.links.find((l) => l.kind === 'lead' || l.kind === 'client')
              return (
                <Pressable key={e.id} disabled={!link} onPress={() => link && router.push(`/${link.kind}/${link.id}` as never)} style={[ui.row, i > 0 && ui.rowDivider]}>
                  <Text style={s.time}>{e.start}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title} numberOfLines={1}>{e.title}</Text>
                    <Text style={ui.subtitle} numberOfLines={1}>{e.with}{e.where ? ` · ${e.where}` : ''}</Text>
                  </View>
                  {link && <Feather name="chevron-right" size={16} color={colors.placeholder} />}
                </Pressable>
              )
            })}
          </Card>
        </View>

        {replies.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Replies to review" action="Inbox" onAction={() => router.push('/inbox')} />
            <Card>
              {replies.map((r, i) => (
                <Pressable key={r.id} onPress={() => router.push(`/message/${r.messageId}`)} style={[ui.row, i > 0 && ui.rowDivider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title} numberOfLines={1}>{r.from}</Text>
                    <Text style={ui.subtitle} numberOfLines={1}>{r.subject}</Text>
                  </View>
                  <Pill label="Draft" tone="green" />
                </Pressable>
              ))}
            </Card>
          </View>
        )}

        <View style={s.section}>
          <SectionHeader title="Sales activity, last 8 weeks" action="Leads" onAction={() => router.push('/leads')} />
          <Card style={{ padding: 16 }}>
            <PipelineChart trend={getSalesTrend()} />
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Leaderboard · December" action="Full board" onAction={() => router.push('/leaderboard')} />
          <Card>
            {salesLeaderboard('December', state.board).map((r, i) => {
              const me = r.rep.id === state.userId
              return (
                <View key={r.rep.id} style={[ui.row, i > 0 && ui.rowDivider, me && { backgroundColor: tones.blue.bg }]}>
                  <Text style={s.rank}>{r.rank}</Text>
                  <Avatar initials={r.rep.initials} color={r.rep.color} size={32} />
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title}>{r.rep.name}{me ? ' · you' : ''}</Text>
                    <Text style={ui.subtitle}>{r.won} won · {r.calls} calls</Text>
                  </View>
                  <Text style={[ui.title, { fontVariant: ['tabular-nums'] }]}>{randShort(r.wonValue)}</Text>
                </View>
              )
            })}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export const dashStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 16, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 16, fontWeight: '700', color: colors.ink },
  iconButton: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#DC2626', borderWidth: 2, borderColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 9.5, fontWeight: '700' },
  h1: { fontSize: 24, fontWeight: '700', color: colors.ink, letterSpacing: -0.4 },
  muted: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  section: { marginTop: 22 },
  time: { width: 42, fontSize: 12.5, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
  rank: { width: 16, fontSize: 12.5, fontWeight: '600', color: colors.textFaint },
})
const s = dashStyles
