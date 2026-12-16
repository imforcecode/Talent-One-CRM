import { Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter, type Href } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { RECRUITER } from '@shared/recruiter-dashboard'
import { colors } from '@shared/theme'
import { Avatar, Card, Pill, styles as ui } from '../components/ui'
import { ScreenTitle } from '../components/kit'

type Item = { icon: React.ComponentProps<typeof Feather>['name']; label: string; href?: Href }

const ITEMS: Item[] = [
  { icon: 'briefcase', label: 'Jobs', href: '/jobs' },
  { icon: 'calendar', label: 'Calendar & Tasks', href: '/calendar' },
  { icon: 'video', label: 'Interviews', href: '/interviews' },
  { icon: 'phone', label: 'Calls', href: '/calls' },
  { icon: 'grid', label: 'Dialler', href: '/dialler' },
  { icon: 'zap', label: 'Smart Helpers', href: '/helpers' },
  { icon: 'award', label: 'Leaderboard', href: '/leaderboard' },
]

export function MoreScreen() {
  const router = useRouter()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <ScreenTitle title="More" />
        <Card style={{ marginTop: 16 }}>
          <View style={ui.row}>
            <Avatar initials={RECRUITER.initials} color={RECRUITER.color} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{RECRUITER.name}</Text>
              <Text style={ui.subtitle}>{RECRUITER.title} · Recruitment</Text>
            </View>
          </View>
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
      </ScrollView>
    </SafeAreaView>
  )
}
