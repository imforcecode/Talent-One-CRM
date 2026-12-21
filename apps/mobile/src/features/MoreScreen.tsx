import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, type Href } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { useSession, useUser } from '../auth/session'
import { ROLE_LABELS } from './account/AccountScreen'
import { colors } from '@shared/theme'
import { Avatar, Card, Pill, styles as ui } from '../components/ui'
import { ScreenTitle } from '../components/kit'

type Item = { icon: React.ComponentProps<typeof Feather>['name']; label: string; href?: Href }

const SALES_ITEMS: Item[] = [
  { icon: 'radio', label: 'Companies hiring', href: '/hiring' },
  { icon: 'file-text', label: 'SLA proposals', href: '/proposals' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'send', label: 'Campaigns', href: '/campaigns' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
  { icon: 'award', label: 'Leaderboard', href: '/leaderboard' },
]

const RECRUITMENT_ITEMS: Item[] = [
  { icon: 'briefcase', label: 'Jobs', href: '/jobs' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'video', label: 'Interviews', href: '/interviews' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
  { icon: 'award', label: 'Leaderboard', href: '/leaderboard' },
]

const HR_ITEMS: Item[] = [
  { icon: 'file-text', label: 'SLA proposals', href: '/proposals' },
  { icon: 'bar-chart-2', label: 'Reports', href: '/reports' },
  { icon: 'phone-call', label: 'Call records', href: '/call-records' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
]

const MANAGEMENT_ITEMS: Item[] = [
  { icon: 'file-text', label: 'SLA proposals', href: '/proposals' },
  { icon: 'radio', label: 'Companies hiring', href: '/hiring' },
  { icon: 'bar-chart-2', label: 'Reports', href: '/reports' },
  { icon: 'phone-call', label: 'Call records', href: '/call-records' },
  { icon: 'send', label: 'Campaigns', href: '/campaigns' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
  { icon: 'award', label: 'Leaderboard', href: '/leaderboard' },
]

const IT_ITEMS: Item[] = [
  { icon: 'shield', label: 'Security', href: '/security' },
  { icon: 'life-buoy', label: 'Tickets', href: '/tickets' },
  { icon: 'users', label: 'Users & Roles', href: '/users' },
  { icon: 'lock', label: 'Permissions', href: '/permissions' },
  { icon: 'file-text', label: 'Audit log', href: '/audit' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
]

export function MoreScreen() {
  const router = useRouter()
  const user = useUser()
  const { signOut } = useSession()
  const ITEMS = user.role === 'sales' ? SALES_ITEMS : user.role === 'hr' ? HR_ITEMS : user.role === 'management' ? MANAGEMENT_ITEMS : user.role === 'it_admin' ? IT_ITEMS : RECRUITMENT_ITEMS
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <ScreenTitle title="More" />
        <Card style={{ marginTop: 16 }}>
          <Pressable onPress={() => router.push('/account')} style={ui.row} accessibilityRole="button" accessibilityLabel="My account">
            <Avatar initials={user.initials} color={user.color} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{user.name}</Text>
              <Text style={ui.subtitle}>{user.title} · {ROLE_LABELS[user.role]}</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.placeholder} />
          </Pressable>
        </Card>
        <Card style={{ marginTop: 14 }}>
          {ITEMS.map((it, i) => (
            <Pressable key={it.label} disabled={!it.href} onPress={() => it.href && router.push(it.href)}
              style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
              <Feather name={it.icon} size={18} color={it.href ? colors.ink : colors.placeholder} />
              <Text style={[ui.title, { flex: 1, color: it.href ? colors.ink : colors.textFaint }]}>{it.label}</Text>
              {it.href ? <Feather name="chevron-right" size={16} color={colors.placeholder} /> : <Pill label="Coming next" />}
            </Pressable>
          ))}
        </Card>
        <Card style={{ marginTop: 14 }}>
          {user.role !== 'it_admin' && (
            <Pressable onPress={() => router.push('/support')} style={ui.row}>
              <Feather name="life-buoy" size={18} color={colors.ink} />
              <Text style={[ui.title, { flex: 1 }]}>Help & support</Text>
              <Feather name="chevron-right" size={16} color={colors.placeholder} />
            </Pressable>
          )}
          <Pressable onPress={() => router.push('/notifications')} style={[ui.row, user.role !== 'it_admin' && ui.rowDivider]}>
            <Feather name="bell" size={18} color={colors.ink} />
            <Text style={[ui.title, { flex: 1 }]}>Notifications</Text>
            <Feather name="chevron-right" size={16} color={colors.placeholder} />
          </Pressable>
          <Pressable onPress={signOut} style={[ui.row, ui.rowDivider]} accessibilityRole="button">
            <Feather name="log-out" size={18} color="#B91C1C" />
            <Text style={[ui.title, { flex: 1, color: '#B91C1C' }]}>Sign out</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  )
}
