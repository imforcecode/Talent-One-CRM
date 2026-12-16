import { Feather } from '@expo/vector-icons'
import { Tabs } from 'expo-router/js-tabs'
import { colors } from '@shared/theme'

type IconName = React.ComponentProps<typeof Feather>['name']

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'candidates', title: 'Candidates', icon: 'users' },
  { name: 'matches', title: 'Matches', icon: 'heart' },
  { name: 'inbox', title: 'Inbox', icon: 'mail' },
  { name: 'calendar', title: 'Calendar', icon: 'calendar' },
]

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.canvas },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarIcon: ({ color, size }) => <Feather name={t.icon} color={String(color)} size={size - 2} /> }}
        />
      ))}
    </Tabs>
  )
}
