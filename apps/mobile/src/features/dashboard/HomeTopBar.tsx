import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { unreadCount } from '@shared/notifications'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Avatar } from '../../components/ui'
import { dashStyles as s } from '../sales/SalesDashboardScreen'

/** Logo, search, notifications and account, at the top of a home screen. */
export function HomeTopBar() {
  const router = useRouter()
  const user = useUser()
  const { state } = useRecruitment()
  const unread = unreadCount(state, TODAY, user.role)
  return (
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
  )
}
