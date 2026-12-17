import { Feather } from '@expo/vector-icons'
import { Tabs } from 'expo-router/js-tabs'
import { colors } from '@shared/theme'
import { useUser } from '../../auth/session'

type IconName = React.ComponentProps<typeof Feather>['name']

type Tab = { name: string; title: string; icon: IconName; sales: boolean; recruitment: boolean }

// Every tab file has to be listed; the ones a role doesn't use are hidden with href: null.
const TABS: Tab[] = [
  { name: 'index', title: 'Home', icon: 'home', sales: true, recruitment: true },
  { name: 'candidates', title: 'Candidates', icon: 'users', sales: false, recruitment: true },
  { name: 'matches', title: 'Matches', icon: 'heart', sales: false, recruitment: true },
  { name: 'leads', title: 'Leads', icon: 'target', sales: true, recruitment: false },
  { name: 'clients', title: 'Clients', icon: 'briefcase', sales: true, recruitment: false },
  { name: 'inbox', title: 'Inbox', icon: 'mail', sales: true, recruitment: true },
  { name: 'more', title: 'More', icon: 'menu', sales: true, recruitment: true },
]

export default function TabsLayout() {
  const sales = useUser().role === 'sales'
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
          options={{ title: t.title, href: (sales ? t.sales : t.recruitment) ? undefined : null, tabBarIcon: ({ color, size }) => <Feather name={t.icon} color={String(color)} size={size - 2} /> }}
        />
      ))}
    </Tabs>
  )
}
