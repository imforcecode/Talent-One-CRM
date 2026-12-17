import { FlatList, Pressable, Text, View } from 'react-native'
import { Stack, useRouter, type Href } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { notificationsFor, type AppNotification, type NotifyKind } from '@shared/notifications'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { styles as ui } from '../../components/ui'
import { listItem } from '../candidates/CandidatesScreen'

const ICON: Record<NotifyKind, React.ComponentProps<typeof Feather>['name']> = { email: 'mail', interviews: 'video', tasks: 'check-square', calls: 'phone', signals: 'radio', proposals: 'file-text' }

function href(n: AppNotification): Href {
  const t = n.target
  if (t.kind === 'message') return `/message/${t.id}`
  if (t.kind === 'interview') return `/interview/${t.id}`
  if (t.kind === 'call') return `/call/${t.id}`
  if (t.kind === 'lead') return `/lead/${t.id}`
  if (t.kind === 'signal') return `/signal/${t.id}`
  return '/calendar'
}

export function NotificationsScreen() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const list = notificationsFor(state, TODAY, useUser().role)
  const unread = list.filter((n) => !state.readNotifications.includes(n.id))

  return (
    <>
      <Stack.Screen options={{ headerRight: () => unread.length ? (
        <Pressable onPress={() => dispatch({ type: 'markNotificationsRead', ids: list.map((n) => n.id) })} hitSlop={8}>
          <Text style={ui.link}>Mark all read</Text>
        </Pressable>
      ) : null }} />
      <FlatList
        style={{ backgroundColor: colors.canvas }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        data={list}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>You're all caught up.</Text>}
        ListFooterComponent={
          <Pressable onPress={() => router.push('/account')} style={{ alignSelf: 'center', padding: 14 }}>
            <Text style={ui.link}>Notification settings</Text>
          </Pressable>
        }
        renderItem={({ item: n, index }) => {
          const isNew = !state.readNotifications.includes(n.id)
          return (
            <Pressable onPress={() => { dispatch({ type: 'markNotificationsRead', ids: [n.id] }); router.push(href(n)) }}
              style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1EFEB', alignItems: 'center', justifyContent: 'center' }}>
                <Feather name={ICON[n.kind]} size={15} color={colors.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[ui.title, !isNew && { fontWeight: '500', color: colors.text }]} numberOfLines={1}>{n.title}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{n.detail}</Text>
              </View>
              {isNew && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#4F46E5' }} accessibilityLabel="New" />}
            </Pressable>
          )
        }}
      />
    </>
  )
}
