import { Pressable, ScrollView, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { fileSize, recipientLine, type ReplyMode } from '@shared/mail'
import { CATEGORY_TONE, dayLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { MailMessage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, styles as ui } from '../../components/ui'
import { LinkifiedText, SignatureImages } from '../../components/RichText'
import { LinkChips } from '../../components/LinkChips'

export function MessageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useRecruitment()
  const m = state.messages.find((x) => x.id === id)
  if (!m) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Message not found.</Text></View>
  return <Message m={m} />
}

function Message({ m }: { m: MailMessage }) {
  const { dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const inTrash = m.folder === 'trash'
  const compose = (mode: ReplyMode) => router.push({ pathname: '/compose', params: { mode, source: m.id } })
  const leave = (message: string) => { toast(message); router.back() }

  return (
    <>
      <Stack.Screen options={{
        title: '',
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 20 }}>
            {m.folder === 'inbox' && <>
              <Pressable accessibilityLabel={m.flagged ? 'Remove flag' : 'Flag'} hitSlop={8} onPress={() => dispatch({ type: 'toggleFlag', messageId: m.id })}>
                <Feather name="flag" size={18} color={m.flagged ? '#B45309' : colors.text} />
              </Pressable>
              <Pressable accessibilityLabel="Mark as unread" hitSlop={8} onPress={() => { dispatch({ type: 'setUnread', messageId: m.id, unread: true }); leave('Marked as unread') }}>
                <Feather name="mail" size={18} color={colors.text} />
              </Pressable>
              <Pressable accessibilityLabel="Archive" hitSlop={8} onPress={() => { dispatch({ type: 'archiveMessage', messageId: m.id }); leave('Archived') }}>
                <Feather name="archive" size={18} color={colors.text} />
              </Pressable>
            </>}
            {inTrash && (
              <Pressable accessibilityLabel="Restore" hitSlop={8} onPress={() => { dispatch({ type: 'restoreMessage', messageId: m.id }); leave('Restored') }}>
                <Feather name="rotate-ccw" size={18} color={colors.text} />
              </Pressable>
            )}
            <Pressable accessibilityLabel={inTrash ? 'Delete for good' : 'Delete'} hitSlop={8}
              onPress={() => { dispatch({ type: 'deleteMessage', messageId: m.id }); leave(inTrash ? 'Deleted for good' : 'Moved to Deleted') }}>
              <Feather name="trash-2" size={18} color="#B91C1C" />
            </Pressable>
          </View>
        ),
      }} />
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}>
          <View style={{ flexDirection: 'row' }}><Pill label={m.category} tone={CATEGORY_TONE[m.category]} /></View>
          <Text style={{ fontSize: 19, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 }}>{m.subject || '(No subject)'}</Text>
          <View style={{ gap: 2 }}>
            <Text style={ui.title}>{m.from}</Text>
            <Text style={ui.subtitle}>{m.fromEmail}</Text>
            <Text style={ui.subtitle}>To: {recipientLine(m.to) || '(No recipients)'}{m.cc.length > 0 ? ` · Cc: ${recipientLine(m.cc)}` : ''}</Text>
            <Text style={ui.subtitle}>{dayLabel(m.at)} at {m.at.slice(11, 16)}</Text>
          </View>
          <LinkChips links={m.links} />
          <Card style={{ padding: 16 }}>
            <LinkifiedText text={m.body} style={{ fontSize: 14.5, lineHeight: 22, color: colors.text }} />
            {!!m.signatureImages?.length && <View style={{ marginTop: 12 }}><SignatureImages images={m.signatureImages} /></View>}
          </Card>
          {m.attachments.map((a) => (
            <Pressable key={a.name} onPress={() => toast('Attachments open once Microsoft 365 is connected')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface }}>
              <Feather name="paperclip" size={15} color={colors.textMuted} />
              <Text style={[ui.title, { flex: 1, fontWeight: '500' }]} numberOfLines={1}>{a.name}</Text>
              <Text style={ui.subtitle}>{fileSize(a.size)}</Text>
            </Pressable>
          ))}
          {m.folder === 'inbox' && m.draft && (
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: '#CFE8DE', backgroundColor: '#F4FBF8', padding: 14, gap: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>Reply drafted for you</Text>
              <Text style={{ fontSize: 13, color: colors.text, lineHeight: 19 }} numberOfLines={4}>{m.draft}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Review and send" variant="primary" style={{ flex: 1 }} onPress={() => compose('reply')} />
                <Button label="Dismiss" onPress={() => dispatch({ type: 'discardDraft', messageId: m.id })} />
              </View>
            </View>
          )}
          {!!m.repliedAt && <Text style={{ fontSize: 12.5, color: '#15803D' }}>You replied {dayLabel(m.repliedAt)} at {m.repliedAt.slice(11, 16)}.</Text>}
        </ScrollView>
        {!inTrash && (
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface, paddingBottom: 18 }}>
            {([['reply', 'corner-up-left', 'Reply'], ['replyAll', 'users', 'Reply all'], ['forward', 'corner-up-right', 'Forward']] as const).map(([mode, icon, label]) => (
              <Pressable key={mode} onPress={() => compose(mode)} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, gap: 3 }}>
                <Feather name={icon} size={18} color={colors.ink} />
                <Text style={{ fontSize: 11.5, color: colors.text }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </>
  )
}
