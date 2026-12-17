import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { eventsOn } from '@shared/recruitment'
import { filterSignals, foundAgo, scoutKpis } from '@shared/scout'
import { repOf } from '@shared/sales'
import { unreadCount } from '@shared/notifications'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Avatar, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { dashStyles as s } from '../sales/SalesDashboardScreen'
import { CompanyTile } from '../sales/bits'
import { nowStamp } from '../sales/ids'
import { SourceLine, StatusPill } from './bits'

/** HR's home: companies that are hiring, not candidates. */
export function HrDashboardScreen() {
  const router = useRouter()
  const user = useUser()
  const { state } = useRecruitment()
  const unread = unreadCount(state, TODAY, user.role)
  const fresh = filterSignals(state.signals, 'New').slice(0, 5)
  const handed = filterSignals(state.signals, 'Handed to Sales').slice(0, 4)
  const today = eventsOn(state, TODAY)
  const now = nowStamp()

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
          <Text style={s.muted}>{fresh.length} companies hiring to contact · {today.length} {today.length === 1 ? 'meeting' : 'meetings'} today</Text>
        </View>

        <KpiCards kpis={scoutKpis(state, TODAY)} />

        <View style={s.section}>
          <SectionHeader title="Just found hiring" action="All" onAction={() => router.push('/hiring')} />
          <Card>
            {fresh.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>You’re all caught up. New posts appear here as the scout finds them.</Text>}
            {fresh.map((x, i) => (
              <Pressable key={x.id} onPress={() => router.push(`/signal/${x.id}`)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
                <CompanyTile name={x.company} size={36} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Text style={[ui.title, { flexShrink: 1 }]} numberOfLines={1}>{x.company}</Text>
                    {x.urgent && <Feather name="zap" size={12} color="#EA580C" accessibilityLabel="Urgent" />}
                  </View>
                  <Text style={ui.subtitle} numberOfLines={1}>{x.roles}</Text>
                  <SourceLine s={x} now={foundAgo(x.foundAt, now)} />
                </View>
                <Feather name="chevron-right" size={16} color={colors.placeholder} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Handed to Sales" />
          <Card>
            {handed.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing handed over yet.</Text>}
            {handed.map((x, i) => {
              const lead = state.leads.find((l) => l.id === x.leadId)
              return (
                <Pressable key={x.id} onPress={() => router.push(`/signal/${x.id}`)} style={[ui.row, i > 0 && ui.rowDivider]}>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title} numberOfLines={1}>{x.company}</Text>
                    <Text style={ui.subtitle} numberOfLines={1}>{lead ? `With ${repOf(lead.ownerId)?.name ?? 'Sales'}` : 'With Sales'}</Text>
                  </View>
                  <StatusPill s={x} />
                </Pressable>
              )
            })}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Today" action="Calendar" onAction={() => router.push('/calendar')} />
          <Card>
            {today.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing booked today.</Text>}
            {today.map((e, i) => (
              <View key={e.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Text style={s.time}>{e.start}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{e.title}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{e.with}{e.where ? ` · ${e.where}` : ''}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>

        <View style={[s.section, { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: tones.blue.bg }]}>
          <Feather name="lock" size={15} color={tones.blue.fg} style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: tones.blue.fg }}>
            Candidates and CVs stay with Recruitment. You see how many people in our pool fit each post, never who they are.
          </Text>
          <Pill label="POPIA" tone="blue" />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
