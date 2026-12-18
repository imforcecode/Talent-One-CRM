import { accountSignature } from '@shared/recruitment'
import { outreachFor } from '@shared/scout'
import { useUser } from '../../auth/session'
import { linksForEmail } from '@shared/sales'
import { useMemo, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import {
  composeFrom, contacts as allContacts, draftFromMessage, draftHasContent, emptyDraft, fileSize, isEmail, parseRecipients,
  recipientLine, sendProblem, suggestContacts, type DraftInput, type ReplyMode,
} from '@shared/mail'
import { colors } from '@shared/theme'
import type { Recipient } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { styles as ui } from '../../components/ui'
import { SignatureImages } from '../../components/RichText'
import { LinkChips } from '../../components/LinkChips'
import { LIMITS } from '@shared/limits'

const nowStamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`

/** New mail, reply, forward or an opened draft. Closing keeps your work in Drafts. */
export function ComposeScreen() {
  const params = useLocalSearchParams<{ draft?: string; mode?: ReplyMode; source?: string; to?: string; signal?: string }>()
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const contacts = useMemo(() => allContacts(state), [state])

  const [setup] = useState(() => {
    const saved = params.draft ? state.messages.find((m) => m.id === params.draft) : undefined
    if (saved) return { id: saved.id, draft: draftFromMessage(saved), title: 'Draft', existing: true }
    const source = params.source ? state.messages.find((m) => m.id === params.source) : undefined
    const id = `m-${Date.now()}`
    if (source && params.mode) {
      return { id, draft: composeFrom(source, params.mode, accountSignature(state.account), state.me), title: params.mode === 'forward' ? 'Forward' : params.mode === 'replyAll' ? 'Reply all' : 'Reply', existing: false }
    }
    const signal = params.signal ? state.signals.find((s) => s.id === params.signal) : undefined
    if (signal) {
      const pitch = outreachFor(signal, { name: user.name, title: user.title, phone: state.account.callerId })
      return { id, draft: { ...emptyDraft([{ name: signal.contact.name, email: signal.contact.email }], [], accountSignature(state.account)), subject: pitch.emailSubject, body: pitch.emailBody }, title: 'New email', existing: false }
    }
    const to = params.to ? [contacts.find((c) => c.email === params.to) ?? { name: '', email: params.to }] : []
    const candidate = state.candidates.find((c) => c.email === params.to)
    return { id, draft: emptyDraft(to, candidate ? [{ kind: 'candidate', id: candidate.id }] : linksForEmail(state, params.to), accountSignature(state.account)), title: 'New email', existing: false }
  })
  const [draft, setDraft] = useState<DraftInput>(setup.draft)
  const [showCc, setShowCc] = useState(setup.draft.cc.length > 0)
  const [tried, setTried] = useState(false)
  const set = <K extends keyof DraftInput>(k: K, v: DraftInput[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const problem = sendProblem(draft)

  function send() {
    setTried(true)
    if (problem) return
    dispatch({ type: 'sendMessage', id: setup.id, draft, at: nowStamp() })
    toast(`Sent to ${recipientLine(draft.to)}`)
    router.back()
  }

  function close() {
    const changed = JSON.stringify(draft) !== JSON.stringify(setup.draft)
    if (draftHasContent(draft, accountSignature(state.account)) && (changed || !setup.existing)) {
      dispatch({ type: 'saveDraft', id: setup.id, draft, at: nowStamp() })
      toast('Saved to Drafts')
    }
    router.back()
  }

  function discard() {
    if (setup.existing) dispatch({ type: 'deleteMessage', messageId: setup.id })
    toast('Draft discarded')
    router.back()
  }

  return (
    <>
      <Stack.Screen options={{
        title: setup.title,
        headerLeft: () => <Pressable onPress={close} hitSlop={10} style={{ marginRight: 12 }}><Text style={ui.link}>Close</Text></Pressable>,
        headerRight: () => (
          <Pressable onPress={send} hitSlop={10} accessibilityLabel="Send" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.ink, paddingHorizontal: 14, height: 34, borderRadius: 10 }}>
            <Feather name="send" size={14} color="#fff" /><Text style={{ color: '#fff', fontWeight: '600', fontSize: 13.5 }}>Send</Text>
          </Pressable>
        ),
      }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.surface }} keyboardVerticalOffset={90}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
          {tried && problem && <Text style={{ color: '#B91C1C', fontSize: 12.5, paddingHorizontal: 16, paddingTop: 10 }}>{problem}</Text>}
          <RecipientField label="To" value={draft.to} onChange={(v) => set('to', v)} contacts={contacts}
            right={!showCc ? <Pressable onPress={() => setShowCc(true)} hitSlop={8}><Text style={ui.link}>Cc</Text></Pressable> : undefined} />
          {showCc && <RecipientField label="Cc" value={draft.cc} onChange={(v) => set('cc', v)} contacts={contacts} />}
          <View style={row}>
            <Text style={label}>Subject</Text>
            <TextInput maxLength={LIMITS.subject} value={draft.subject} onChangeText={(v) => set('subject', v)} placeholderTextColor={colors.placeholder}
              style={{ flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink, paddingVertical: 6 }} accessibilityLabel="Subject" />
          </View>
          {draft.links.length > 0 && <View style={{ paddingHorizontal: 16, paddingTop: 12 }}><LinkChips links={draft.links} /></View>}
          <TextInput maxLength={LIMITS.message} value={draft.body} onChangeText={(v) => set('body', v)} multiline textAlignVertical="top" placeholder="Write your message"
            placeholderTextColor={colors.placeholder} accessibilityLabel="Message"
            style={{ minHeight: 280, padding: 16, fontSize: 15, lineHeight: 22, color: colors.ink }} />
          {!!draft.signatureImages?.length && (
            <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
              <Text style={[ui.subtitle, { marginBottom: 6 }]}>Signature pictures</Text>
              <SignatureImages images={draft.signatureImages} onRemove={(id) => set('signatureImages', draft.signatureImages!.filter((x) => x.id !== id))} />
            </View>
          )}
          {draft.attachments.map((a) => (
            <View key={a.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong }}>
              <Feather name="paperclip" size={15} color={colors.textMuted} />
              <Text style={[ui.title, { flex: 1, fontWeight: '500' }]} numberOfLines={1}>{a.name}</Text>
              <Text style={ui.subtitle}>{fileSize(a.size)}</Text>
              <Pressable hitSlop={8} accessibilityLabel={`Remove ${a.name}`} onPress={() => set('attachments', draft.attachments.filter((x) => x !== a))}>
                <Feather name="x" size={16} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={discard} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', padding: 16 }}>
            <Feather name="trash-2" size={15} color="#B91C1C" /><Text style={{ color: '#B91C1C', fontWeight: '600' }}>Discard</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  )
}

const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }
const label = { fontSize: 13.5, color: colors.textFaint, width: 54 }

function RecipientField({ label: text, value, onChange, contacts, right }: {
  label: string; value: Recipient[]; onChange: (v: Recipient[]) => void; contacts: Recipient[]; right?: React.ReactNode
}) {
  const [input, setInput] = useState('')
  const suggestions = suggestContacts(contacts, input, value)

  function commit(raw = input) {
    const parsed = parseRecipients(raw, contacts).filter((r) => !value.some((v) => v.email.toLowerCase() === r.email.toLowerCase()))
    if (parsed.length) { onChange([...value, ...parsed]); setInput('') }
  }

  return (
    <View>
      <View style={[row, { alignItems: 'flex-start' }]}>
        <Text style={[label, { paddingTop: 7 }]}>{text}</Text>
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {value.map((r) => (
            <Pressable key={r.email} onPress={() => onChange(value.filter((x) => x !== r))} accessibilityLabel={`Remove ${r.name || r.email}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 10, paddingRight: 6, height: 28, borderRadius: 14, backgroundColor: isEmail(r.email) ? '#EEF2FF' : '#FEF2F2' }}>
              <Text style={{ fontSize: 13, color: isEmail(r.email) ? '#3730A3' : '#B91C1C' }}>{r.name || r.email}</Text>
              <Feather name="x" size={12} color="#3730A3" />
            </Pressable>
          ))}
          <TextInput maxLength={LIMITS.email} value={input} accessibilityLabel={text} autoCapitalize="none" keyboardType="email-address" autoCorrect={false}
            onChangeText={(v) => { if (/[,;\s]$/.test(v) && isEmail(v.slice(0, -1))) commit(v); else setInput(v) }}
            onSubmitEditing={() => commit()} onBlur={() => commit()}
            style={{ flex: 1, minWidth: 120, fontSize: 15, color: colors.ink, paddingVertical: 6 }} />
        </View>
        {right}
      </View>
      {suggestions.length > 0 && (
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surfaceMuted }}>
          {suggestions.map((r) => (
            <Pressable key={r.email} onPress={() => { onChange([...value, r]); setInput('') }} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
              <Text style={ui.title}>{r.name || r.email}</Text>
              <Text style={ui.subtitle}>{r.email}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}
