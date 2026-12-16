import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { CATEGORY_TONE, dayLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { MailMessage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, styles as ui } from '../../components/ui'
import { TextBox } from '../../components/kit'
import { LinkChips } from '../../components/LinkChips'

export function MessageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useRecruitment()
  const m = state.messages.find((x) => x.id === id)
  if (!m) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Message not found.</Text></View>
  return <Message key={m.id} m={m} />
}

function Message({ m }: { m: MailMessage }) {
  const { dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const [reply, setReply] = useState(m.draft ?? '')

  function send() {
    dispatch({ type: 'sendReply', messageId: m.id, body: reply, id: `m-${Date.now()}`, at: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` })
    toast(`Reply sent to ${m.from.split(' · ')[0]}`)
    router.back()
  }

  return (
    <>
      <Stack.Screen options={{
        title: '',
        headerRight: m.folder === 'inbox' ? () => (
          <View style={{ flexDirection: 'row', gap: 18 }}>
            <Pressable accessibilityLabel={m.flagged ? 'Remove flag' : 'Flag'} hitSlop={8} onPress={() => dispatch({ type: 'toggleFlag', messageId: m.id })}>
              <Feather name="flag" size={18} color={m.flagged ? '#B45309' : colors.text} />
            </Pressable>
            <Pressable accessibilityLabel="Archive" hitSlop={8} onPress={() => { dispatch({ type: 'archiveMessage', messageId: m.id }); toast('Archived'); router.back() }}>
              <Feather name="archive" size={18} color={colors.text} />
            </Pressable>
          </View>
        ) : undefined,
      }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }} keyboardVerticalOffset={90}>
        <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row' }}><Pill label={m.category} tone={CATEGORY_TONE[m.category]} /></View>
          <Text style={{ fontSize: 19, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 }}>{m.subject}</Text>
          <View>
            <Text style={ui.title}>{m.from}</Text>
            <Text style={ui.subtitle}>{m.fromEmail} · {dayLabel(m.at)} at {m.at.slice(11, 16)}</Text>
          </View>
          <LinkChips links={m.links} />
          <Card style={{ padding: 16 }}>
            <Text style={{ fontSize: 14.5, lineHeight: 22, color: colors.text }}>{m.body}</Text>
          </Card>

          {m.folder === 'inbox' && (
            <View style={{ gap: 8, marginTop: 4 }}>
              {!!m.repliedAt && !m.draft && <Text style={{ fontSize: 12.5, color: '#15803D' }}>You replied {dayLabel(m.repliedAt)} at {m.repliedAt.slice(11, 16)}.</Text>}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {m.draft && <Feather name="star" size={14} color="#0F766E" />}
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                  {m.draft ? 'Reply drafted for you. Check it before sending.' : 'Reply'}
                </Text>
              </View>
              <TextBox value={reply} onChangeText={setReply} placeholder="Write a reply" accessibilityLabel="Reply"
                style={m.draft ? { minHeight: 190, borderColor: '#CFE8DE', backgroundColor: '#F4FBF8' } : undefined} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {m.draft && <Button label="Discard" style={{ flex: 1 }} onPress={() => { dispatch({ type: 'discardDraft', messageId: m.id }); setReply('') }} />}
                <Button label="Send" variant="primary" style={{ flex: 2, opacity: reply.trim() ? 1 : 0.4 }} disabled={!reply.trim()} onPress={send}
                  icon={<Feather name="send" size={14} color="#fff" />} />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  )
}
