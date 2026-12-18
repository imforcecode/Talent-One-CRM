import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { can } from '@shared/permissions'
import { randCompact } from '@shared/sales'
import {
  SLA_STATUS_LABEL, SLA_STATUS_TONE, approvalBlock, defaultTerms, estimatedFees, policyFlags, proposalFor, slaEmail, termErrors,
  type SlaProposal, type SlaTerms,
} from '@shared/sla'
import { colors, tones } from '@shared/theme'
import type { Lead } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { fields } from '../../components/kit'
import { newId, nowStamp } from '../sales/ids'
import { LIMITS, digitsOnly } from '@shared/limits'

/** The lead's SLA proposal on the phone: draft, approve, send, and the client's answer. */
export function SlaSection({ lead }: { lead: Lead }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const p = proposalFor(state, lead.id)
  const canCreate = can(user.role, 'sla.create')
  const [editing, setEditing] = useState(false)
  const [reviewing, setReviewing] = useState<'approve' | 'changes' | null>(null)
  const [sending, setSending] = useState(false)
  if (!p && !canCreate) return null
  const act = () => ({ at: nowStamp(), by: user.role, byName: user.name })
  const flags = p ? policyFlags(p.terms) : []
  const block = p ? approvalBlock(p, user.role, user.name) : 'none'

  return (
    <View style={{ marginTop: 20 }}>
      <SectionHeader title="SLA proposal" />
      <Card style={{ padding: 16 }}>
        {!p ? (
          <>
            <Text style={ui.subtitle}>No proposal yet. HR or a manager approves the terms before the client sees them.</Text>
            <Button label="Draft SLA" variant="primary" style={{ marginTop: 12 }} icon={<Feather name="edit-3" size={15} color="#fff" />} onPress={() => setEditing(true)} />
          </>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Pill label={SLA_STATUS_LABEL[p.status]} tone={SLA_STATUS_TONE[p.status]} />
              {p.version > 1 && <Pill label={`v${p.version}`} />}
            </View>
            <View style={s.grid}>
              <Term label="Fee" value={`${p.terms.feePct}%`} warn={p.terms.feePct < 15} />
              <Term label="Hires" value={String(p.terms.headcount)} />
              <Term label="Est. fees" value={randCompact(estimatedFees(p.terms))} />
              <Term label="Guarantee" value={`${p.terms.guaranteeDays} days`} warn={p.terms.guaranteeDays > 90} />
              <Term label="Payment" value={`${p.terms.paymentDays} days`} warn={p.terms.paymentDays > 30} />
              <Term label="Exclusive" value={p.terms.exclusiveDays ? `${p.terms.exclusiveDays} days` : 'No'} warn={p.terms.exclusiveDays > 60} />
            </View>
            {!!p.terms.notes && <Text style={[s.body, { marginTop: 10 }]}>{p.terms.notes}</Text>}
            {flags.length > 0 && <Banner tone="amber" icon="alert-triangle" text={`Outside the fee policy (${flags.join(', ').toLowerCase()}): a manager has to approve it.`} />}
            {p.status === 'changes' && !!p.reviewNote && <Banner tone="red" icon="message-square" text={`${p.reviewedBy}: ${p.reviewNote}`} />}

            <View style={{ gap: 8, marginTop: 14 }}>
              {canCreate && (p.status === 'draft' || p.status === 'changes') && <>
                <Button label="Send for approval" variant="primary" icon={<Feather name="send" size={15} color="#fff" />}
                  onPress={() => { dispatch({ type: 'submitProposal', id: p.id, ...act() }); toast(flags.length ? 'Sent to a manager for approval' : 'Sent to HR and managers for approval') }} />
                <Button label="Edit" icon={<Feather name="edit-3" size={15} color={colors.ink} />} onPress={() => setEditing(true)} />
              </>}
              {p.status === 'pending' && !block && <>
                <Button label="Approve" variant="primary" icon={<Feather name="thumbs-up" size={15} color="#fff" />} onPress={() => setReviewing('approve')} />
                <Button label="Ask for changes" icon={<Feather name="thumbs-down" size={15} color={colors.ink} />} onPress={() => setReviewing('changes')} />
              </>}
              {p.status === 'pending' && !!block && (
                <Text style={ui.subtitle}>{p.createdBy === user.name || !can(user.role, 'sla.approve') ? `Waiting for ${flags.length ? 'a manager' : 'HR or a manager'} to approve.` : block}</Text>
              )}
              {canCreate && p.status === 'approved' && <>
                <Button label={`Send to ${lead.contact.name.split(' ')[0] || 'client'}`} variant="primary" disabled={!lead.contact.email}
                  icon={<Feather name="send" size={15} color="#fff" />} onPress={() => setSending(true)} />
                <Button label="Change terms" icon={<Feather name="edit-3" size={15} color={colors.ink} />} onPress={() => setEditing(true)} />
              </>}
              {canCreate && p.status === 'sent' && <>
                <Button label="Client signed" variant="primary" icon={<Feather name="check" size={15} color="#fff" />}
                  onPress={() => { dispatch({ type: 'closeProposal', id: p.id, outcome: 'accepted', ...act() }); toast('Signed. You can mark the lead won.') }} />
                <Button label="Declined" onPress={() => { dispatch({ type: 'closeProposal', id: p.id, outcome: 'declined', ...act() }); toast('Marked as declined') }} />
              </>}
              {canCreate && p.status === 'declined' && <Button label="New version" onPress={() => setEditing(true)} />}
            </View>

            <View style={{ marginTop: 14, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 5 }}>
              {p.history.slice(0, 4).map((h, i) => (
                <Text key={i} style={{ fontSize: 12, color: colors.textMuted }}><Text style={{ fontWeight: '600', color: colors.text }}>{h.by}</Text> · {h.text} · {h.at.slice(5, 10)} {h.at.slice(11, 16)}</Text>
              ))}
            </View>
          </>
        )}
      </Card>
      {editing && <EditorSheet lead={lead} proposal={p} visible onClose={() => setEditing(false)} />}
      {p && <ReviewSheet p={p} decision={reviewing} onClose={() => setReviewing(null)} />}
      {p && <SendSheet p={p} lead={lead} visible={sending} onClose={() => setSending(false)} />}
    </View>
  )
}

function Term({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View style={{ width: '31%' }}>
      <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: '700', color: warn ? '#C2410C' : colors.ink }}>{value}</Text>
    </View>
  )
}

function Banner({ tone, icon, text }: { tone: 'amber' | 'red'; icon: React.ComponentProps<typeof Feather>['name']; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: tones[tone].bg }}>
      <Feather name={icon} size={14} color={tones[tone].fg} style={{ marginTop: 2 }} />
      <Text style={{ flex: 1, fontSize: 12.5, color: tones[tone].fg }}>{text}</Text>
    </View>
  )
}

function Sheet({ title, visible, onClose, action, actionLabel, disabled, children }: {
  title: string; visible: boolean; onClose: () => void; action: () => void; actionLabel: string; disabled?: boolean; children: React.ReactNode
}) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title} numberOfLines={1}>{title}</Text>
          <Pressable onPress={action} hitSlop={10} disabled={disabled}><Text style={[ui.link, { color: disabled ? colors.placeholder : colors.link }]}>{actionLabel}</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

const NUMS: [keyof SlaTerms, string][] = [
  ['headcount', 'Hires'], ['avgSalary', 'Average salary (R a year)'], ['feePct', 'Fee (% of first-year salary)'], ['guaranteeDays', 'Replacement guarantee (days)'],
  ['paymentDays', 'Payment terms (days)'], ['shortlistDays', 'Shortlist within (working days)'], ['exclusiveDays', 'Exclusive search (days, 0 = no)'],
]

function EditorSheet({ lead, proposal, visible, onClose }: { lead: Lead; proposal?: SlaProposal; visible: boolean; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [t, setT] = useState<SlaTerms>(proposal?.terms ?? defaultTerms(lead))
  const errors = termErrors(t)
  const flags = policyFlags(t)
  function save() {
    if (errors.length) return
    dispatch({ type: 'saveProposal', id: proposal?.id ?? newId('sla'), leadId: lead.id, terms: t, at: nowStamp(), by: user.role, byName: user.name })
    toast('Draft saved. Send it for approval when ready.')
    onClose()
  }
  return (
    <Sheet title={proposal ? 'Edit SLA' : 'Draft SLA'} visible={visible} onClose={onClose} action={save} actionLabel="Save" disabled={errors.length > 0}>
      <View><Text style={fields.label}>Roles</Text><TextInput maxLength={LIMITS.short} value={t.roles} onChangeText={(v) => setT({ ...t, roles: v })} style={fields.input} /></View>
      {NUMS.map(([k, label]) => (
        <View key={k}>
          <Text style={fields.label}>{label}</Text>
          <TextInput maxLength={LIMITS.money} value={String(t[k])} keyboardType={k === 'feePct' ? 'decimal-pad' : 'number-pad'} onChangeText={(v) => setT({ ...t, [k]: Number(k === 'feePct' ? v.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1') : digitsOnly(v)) || 0 })} style={fields.input} />
        </View>
      ))}
      <View><Text style={fields.label}>Notes for the client (optional)</Text>
        <TextInput maxLength={LIMITS.message} value={t.notes} onChangeText={(v) => setT({ ...t, notes: v })} multiline style={[fields.input, { minHeight: 70, textAlignVertical: 'top', paddingTop: 10 }]} /></View>
      <Text style={s.body}>Estimated fees: <Text style={{ fontWeight: '700' }}>{randCompact(estimatedFees(t))}</Text>, paid only when someone starts.</Text>
      {errors.length > 0 && <Text style={{ color: '#B91C1C', fontSize: 12.5 }}>{errors.join('. ')}.</Text>}
      {flags.length > 0 && <Text style={{ color: '#9A3412', fontSize: 12.5 }}>{flags.join(', ')}: a manager has to approve this, not HR.</Text>}
    </Sheet>
  )
}

function ReviewSheet({ p, decision, onClose }: { p: SlaProposal; decision: 'approve' | 'changes' | null; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [note, setNote] = useState('')
  const approve = decision === 'approve'
  const ok = approve || note.trim().length > 0
  return (
    <Sheet title={approve ? 'Approve SLA' : 'Ask for changes'} visible={!!decision} onClose={onClose} actionLabel={approve ? 'Approve' : 'Send back'} disabled={!ok}
      action={() => { dispatch({ type: 'reviewProposal', id: p.id, decision: decision!, note, at: nowStamp(), by: user.role, byName: user.name }); toast(approve ? `Approved. ${p.createdBy} can send it now.` : `Sent back to ${p.createdBy}`); setNote(''); onClose() }}>
      <Text style={s.body}>{approve
        ? `${p.company}: ${p.terms.feePct}% fee, ${p.terms.guaranteeDays}-day guarantee, about ${randCompact(estimatedFees(p.terms))} in fees. ${p.createdBy} can then email it to the client.`
        : `Tell ${p.createdBy} what to change on the ${p.company} proposal.`}</Text>
      <TextInput maxLength={LIMITS.message} value={note} onChangeText={setNote} multiline placeholder={approve ? 'Note (optional)' : 'What needs to change'} placeholderTextColor={colors.placeholder}
        style={[fields.input, { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 }]} />
    </Sheet>
  )
}

function SendSheet({ p, lead, visible, onClose }: { p: SlaProposal; lead: Lead; visible: boolean; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const mail = slaEmail(p, lead, { name: user.name })
  return (
    <Sheet title="Send SLA" visible={visible} onClose={onClose} actionLabel="Send"
      action={() => { dispatch({ type: 'sendProposal', id: p.id, mailId: newId('m'), at: nowStamp(), by: user.role, byName: user.name }); toast(`SLA emailed to ${lead.contact.name}`); onClose() }}>
      <Text style={ui.subtitle}>To {lead.contact.name} · {lead.contact.email} · document attached</Text>
      <Text style={ui.title}>{mail.subject}</Text>
      <Text style={s.body}>{mail.body}</Text>
    </Sheet>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: '3.5%', marginTop: 12 },
  body: { fontSize: 13.5, lineHeight: 19, color: colors.ink },
})
