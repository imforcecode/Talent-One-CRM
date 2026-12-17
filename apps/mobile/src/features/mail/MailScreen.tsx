import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { FOLDERS, INBOX_VIEWS, folderBadge, listName, mailPreview, messagesIn, type InboxView } from '@shared/mail'
import { mailTime } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { MailFolder } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow, IconButton, ScreenTitle, SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'

export function MailScreen() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const [folder, setFolder] = useState<MailFolder>('inbox')
  const [view, setView] = useState<InboxView>('All')
  const [query, setQuery] = useState('')
  const list = useMemo(() => messagesIn(state.messages, folder, view, query), [state.messages, folder, view, query])
  const unread = folderBadge(state.messages, 'inbox')

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Mail" subtitle={unread ? `${unread} unread` : 'All caught up'}
              right={<IconButton icon="edit" label="New email" onPress={() => router.push('/compose')} />} />
            <ChipRow options={FOLDERS.map((f) => f.id)} value={folder} onChange={setFolder}
              label={(id) => { const n = folderBadge(state.messages, id); const l = FOLDERS.find((f) => f.id === id)!.label; return n ? `${l} ${n}` : l }} />
            <SearchField value={query} onChangeText={setQuery} placeholder={`Search ${FOLDERS.find((f) => f.id === folder)!.label}`} />
            {folder === 'inbox' ? <ChipRow options={INBOX_VIEWS} value={view} onChange={setView} /> : <View style={{ height: 10 }} />}
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>Nothing here.</Text>}
        renderItem={({ item: m, index }) => (
          <Pressable
            onPress={() => {
              if (m.folder === 'drafts') return router.push({ pathname: '/compose', params: { draft: m.id } })
              if (m.unread) dispatch({ type: 'setUnread', messageId: m.id, unread: false })
              router.push(`/message/${m.id}`)
            }}
            style={({ pressed }) => [listItem(index, list.length), { alignItems: 'flex-start' }, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: m.unread ? colors.accent : 'transparent' }} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[ui.title, { flex: 1, fontWeight: m.unread ? '700' : '500' }]} numberOfLines={1}>
                  {m.folder === 'drafts' && <Text style={{ color: '#B91C1C' }}>[Draft] </Text>}{listName(m, state.me)}
                </Text>
                {m.attachments.length > 0 && <Feather name="paperclip" size={12} color={colors.textFaint} />}
                <Text style={ui.subtitle}>{mailTime(m.at, TODAY)}</Text>
              </View>
              <Text style={{ fontSize: 13, color: m.unread ? colors.ink : colors.text }} numberOfLines={1}>{m.subject || '(No subject)'}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{mailPreview(m)}</Text>
              {(m.draft || m.flagged || m.repliedAt) && (
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                  {m.draft && <Pill label="Reply drafted" tone="green" />}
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
