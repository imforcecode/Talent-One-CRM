import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { TODAY } from '@shared/comms-data'
import { MAIL_FILTERS, filterMessages, mailTime, unreadCount, type MailFilter } from '@shared/recruitment'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow, ScreenTitle, SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'

export function InboxScreen() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const [filter, setFilter] = useState<MailFilter>('All')
  const [query, setQuery] = useState('')
  const list = useMemo(() => filterMessages(state.messages, filter, query), [state.messages, filter, query])
  const drafts = state.messages.filter((m) => m.folder === 'inbox' && m.draft).length

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Inbox" subtitle={`${unreadCount(state)} unread · ${drafts} replies drafted for you`} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Search mail" />
            <ChipRow options={MAIL_FILTERS} value={filter} onChange={setFilter} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>Nothing here.</Text>}
        renderItem={({ item: m, index }) => (
          <Pressable
            onPress={() => { if (m.unread) dispatch({ type: 'setUnread', messageId: m.id, unread: false }); router.push(`/message/${m.id}`) }}
            style={({ pressed }) => [listItem(index, list.length), { alignItems: 'flex-start' }, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: m.unread ? colors.accent : 'transparent' }} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={[ui.title, { flex: 1, fontWeight: m.unread ? '700' : '500' }]} numberOfLines={1}>
                  {m.folder === 'sent' ? `To ${m.to}` : m.from}
                </Text>
                <Text style={ui.subtitle}>{mailTime(m.at, TODAY)}</Text>
              </View>
              <Text style={{ fontSize: 13, color: m.unread ? colors.ink : colors.text }} numberOfLines={1}>{m.subject}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{m.body.split('\n').filter(Boolean)[1] ?? m.body}</Text>
              {(m.draft || m.flagged || m.repliedAt) && (
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                  {m.draft && <Pill label="Draft ready" tone="green" />}
                  {m.repliedAt && <Pill label="Replied" />}
                  {m.flagged && <Pill label="Flagged" tone="amber" />}
                </View>
              )}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  )
}
