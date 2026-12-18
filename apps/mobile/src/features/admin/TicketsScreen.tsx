import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { TODAY } from '@shared/comms-data'
import { LIMITS, cleanText } from '@shared/limits'
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUS_LABEL, TICKET_STATUS_TONE, TICKET_VIEWS, filterTickets, whenLabel, type Ticket, type TicketCategory, type TicketPriority, type TicketStatus, type TicketView } from '@shared/security'
import { can } from '@shared/permissions'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, styles as ui } from '../../components/ui'
import { ChipRow, SearchField, TextBox, fields } from '../../components/kit'
import { newId, nowStamp } from '../sales/ids'
import { Hint, useActor } from './bits'

/** IT Admin: every ticket. Everyone else: their own (the state only holds theirs). */
export function TicketsScreen() {
  const router = useRouter()
  const { state } = useRecruitment()
  const manage = can(useUser().role, 'tickets.manage')
  const [view, setView] = useState<TicketView>(manage ? 'Open' : 'All')
  const [q, setQ] = useState('')
  const [raising, setRaising] = useState(false)
  const list = filterTickets(state.tickets, view, q)
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }}>
      {!manage && <Text style={ui.subtitle}>Something not working, need access, or worried about a suspicious email? Tell IT here.</Text>}
      {!manage && <Button label="New ticket" variant="primary" onPress={() => setRaising(true)} />}
      {manage && <SearchField value={q} onChangeText={setQ} maxLength={LIMITS.search} placeholder="Search tickets" accessibilityLabel="Search tickets" />}
      <ChipRow options={TICKET_VIEWS} value={view} onChange={setView} />
      <Card>
        {list.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>{manage ? 'No tickets here.' : 'You haven’t raised any tickets.'}</Text>}
        {list.map((t, i) => (
          <Pressable key={t.id} onPress={() => router.push(`/ticket/${t.id}`)} style={[ui.row, i > 0 && ui.rowDivider]}>
            <View style={{ flex: 1 }}>
              <Text style={ui.title} numberOfLines={1}>#{t.number} {t.subject}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{manage ? `${t.from.name} · ` : ''}{t.category} · {whenLabel(t.createdAt, TODAY)}</Text>
            </View>
            <Pill label={TICKET_STATUS_LABEL[t.status]} tone={TICKET_STATUS_TONE[t.status]} />
          </Pressable>
        ))}
      </Card>
      {raising && <NewTicketSheet onClose={(id) => { setRaising(false); if (id) router.push(`/ticket/${id}`) }} />}
    </ScrollView>
  )
}

export function TicketScreen({ id }: { id: string }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const actor = useActor()
  const toast = useToast()
  const manage = can(user.role, 'tickets.manage')
  const [reply, setReply] = useState('')
  const t: Ticket | undefined = state.tickets.find((x) => x.id === id)
  if (!t) return <Text style={[ui.subtitle, { padding: 16 }]}>This ticket isn’t available.</Text>
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={ui.subtitle}>#{t.number} · {t.category} · {t.priority} priority</Text>
          <Text style={{ fontSize: 19, fontWeight: '700', color: colors.ink, marginTop: 2 }}>{t.subject}</Text>
          {manage && <Text style={ui.subtitle}>From {t.from.name} · {t.from.email}</Text>}
        </View>
        {manage
          ? <ChipRow options={Object.keys(TICKET_STATUS_LABEL) as TicketStatus[]} value={t.status} onChange={(s) => { dispatch({ type: 'setTicketStatus', id: t.id, status: s, ...actor() }); toast('Status changed') }} label={(s) => TICKET_STATUS_LABEL[s]} />
          : <View style={{ flexDirection: 'row' }}><Pill label={TICKET_STATUS_LABEL[t.status]} tone={TICKET_STATUS_TONE[t.status]} /></View>}
        {t.messages.map((m, i) => (
          <View key={i} style={{ alignSelf: m.it ? 'flex-end' : 'flex-start', maxWidth: '88%', backgroundColor: m.it ? tones.blue.bg : colors.surface, borderRadius: 16, padding: 12, borderWidth: m.it ? 0 : 1, borderColor: colors.border }}>
            <Text style={[ui.subtitle, { marginTop: 0, marginBottom: 3 }]}>{m.by}{m.it ? ' · IT' : ''} · {whenLabel(m.at, TODAY)}</Text>
            <Text style={{ fontSize: 14, color: colors.ink, lineHeight: 20 }}>{m.text}</Text>
          </View>
        ))}
        {manage && t.suggestion && !reply && (
          <View style={{ backgroundColor: tones.lavender.bg, borderRadius: 12, padding: 12, gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: tones.lavender.fg }}>Support agent’s draft</Text>
            <Text style={{ fontSize: 13, color: colors.ink }}>{t.suggestion}</Text>
            <Button label="Use this draft" onPress={() => setReply(t.suggestion!)} />
          </View>
        )}
        <TextBox value={reply} onChangeText={(v) => setReply(cleanText(v, LIMITS.message))} maxLength={LIMITS.message} placeholder={manage ? `Reply to ${t.from.name}` : 'Add more detail for IT'} accessibilityLabel="Reply" style={{ minHeight: 110 }} />
        <Hint>{reply.length} / {LIMITS.message} · Never share passwords or sign-in codes in a ticket.</Hint>
        <Button label="Send reply" variant="primary" disabled={!reply.trim()} onPress={() => { dispatch({ type: 'replyTicket', id: t.id, text: reply, ...actor() }); setReply(''); toast('Reply sent') }} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function NewTicketSheet({ onClose }: { onClose: (id?: string) => void }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [f, setF] = useState({ subject: '', category: 'Bug' as TicketCategory, priority: 'Normal' as TicketPriority, text: '' })
  const valid = f.subject.trim().length >= 4 && f.text.trim().length >= 10
  function send() {
    if (!valid) return
    const id = newId('tk'), at = nowStamp()
    const number = Math.max(1042, ...state.tickets.map((t) => t.number)) + 1
    dispatch({ type: 'raiseTicket', at, ticket: { id, number, subject: f.subject.trim(), category: f.category, priority: f.priority, status: 'open', from: { name: user.name, email: user.email, role: user.role }, createdAt: at, messages: [{ by: user.name, it: false, at, text: f.text.trim() }] } })
    toast(`Ticket #${number} sent to IT`)
    onClose(id)
  }
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onClose()}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={() => onClose()} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>New ticket</Text>
          <Pressable onPress={send} hitSlop={10} disabled={!valid}><Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>Send</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View><Text style={fields.label}>Short summary</Text>
            <TextInput value={f.subject} maxLength={LIMITS.subject} onChangeText={(v) => setF({ ...f, subject: cleanText(v, LIMITS.subject) })} placeholder="e.g. Can’t open a call recording" placeholderTextColor={colors.placeholder} style={fields.input} /></View>
          <View><Text style={fields.label}>What’s it about?</Text><ChipRow options={TICKET_CATEGORIES} value={f.category} onChange={(category) => setF({ ...f, category })} /></View>
          <View><Text style={fields.label}>How urgent?</Text><ChipRow options={TICKET_PRIORITIES} value={f.priority} onChange={(priority) => setF({ ...f, priority })} /></View>
          <View><Text style={fields.label}>What happened?</Text>
            <TextBox value={f.text} maxLength={LIMITS.message} onChangeText={(v) => setF({ ...f, text: cleanText(v, LIMITS.message) })} placeholder="What were you doing, and what happened?" style={{ minHeight: 140 }} /></View>
          <Hint>Never put a password or sign-in code in a ticket. IT will never ask for one.</Hint>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
