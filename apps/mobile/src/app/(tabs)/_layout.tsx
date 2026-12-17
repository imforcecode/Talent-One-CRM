import { Feather } from '@expo/vector-icons'
import { Tabs } from 'expo-router/js-tabs'
import { colors } from '@shared/theme'
import { useUser } from '../../auth/session'
import type { Role } from '@shared/types'

type IconName = React.ComponentProps<typeof Feather>['name']

type Tab = { name: string; title: string; icon: IconName; roles: Role[] }

const ALL: Role[] = ['recruitment', 'sales', 'hr', 'management', 'it_admin']

// Every tab file has to be listed; the ones a role doesn't use are hidden with href: null.
// Candidates and Matches are Recruitment's alone: no other department sees CVs.
const TABS: Tab[] = [
  { name: 'index', title: 'Home', icon: 'home', roles: ALL },
  { name: 'candidates', title: 'Candidates', icon: 'users', roles: ['recruitment'] },
  { name: 'matches', title: 'Matches', icon: 'heart', roles: ['recruitment'] },
  { name: 'hiring', title: 'Hiring', icon: 'radio', roles: ['hr'] },
  { name: 'leads', title: 'Leads', icon: 'target', roles: ['sales', 'hr', 'management'] },
  { name: 'clients', title: 'Clients', icon: 'briefcase', roles: ['sales', 'management'] },
  { name: 'inbox', title: 'Inbox', icon: 'mail', roles: ALL },
  { name: 'more', title: 'More', icon: 'menu', roles: ALL },
]

export default function TabsLayout() {
  const role = useUser().role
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
          options={{ title: t.title, href: t.roles.includes(role) ? undefined : null, tabBarIcon: ({ color, size }) => <Feather name={t.icon} color={String(color)} size={size - 2} /> }}
        />
      ))}
    </Tabs>
  )
}
