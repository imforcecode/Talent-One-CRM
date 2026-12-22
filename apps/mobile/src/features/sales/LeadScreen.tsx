import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { LEAD_STAGES, isOpen, randCompact, reopenBlock, repOf, stageInfo, wonBlock } from '@shared/sales'
import { SALES_TEAM } from '@shared/sales-data'
import { colors, tones } from '@shared/theme'
import { PERMISSION_DENIED, can } from '@shared/permissions'
import type { Lead, LeadStage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { useCall } from '../../calls/CallProvider'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ConfirmSheet } from '../../components/ConfirmSheet'
import { ChipRow, fields } from '../../components/kit'
import { CompanyTile, StagePill, dueText } from './bits'
import { Timeline } from './Timeline'
import { SlaSection } from '../sla/SlaSection'
import { newId, nowStamp } from './ids'
import { LIMITS } from '@shared/limits'

const LOST_REASONS = ['Went with another agency', 'Hiring freeze', 'Fees too high', 'No reply', 'Hiring in-house']

export function LeadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const router = useRouter()
  const toast = useToast()
  const { dial } = useCall()
  const [editing, setEditing] = useState(false)
  const [losing, setLosing] = useState(false)
  /** The stage waiting for a yes: a win, or a won deal being reopened. */
  const [confirming, setConfirming] = useState<LeadStage | null>(null)
  const lead = state.leads.find((l) => l.id === id)
  const canEdit = can(user.role, 'leads.edit')

  if (!lead) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Lead not found.</Text></View>

  const open = isOpen(lead)
  const client = state.clients.find((c) => c.leadId === lead.id)
  const owner = repOf(lead.ownerId)

  function move(stage: LeadStage) {
    if (!lead || stage === lead.stage) return
    const block = stage === 'won' ? wonBlock(state, lead.id) : reopenBlock(state, lead.id)
    if (block) return toast(block, 'warn')
    if (stage === 'lost') return setLosing(true)
    if (stage === 'won' || lead.stage === 'won') return setConfirming(stage)
    apply(stage)
  }

  function apply(stage: LeadStage) {
    if (!lead) return
    setConfirming(null)
    dispatch({ type: 'moveLead', leadId: lead.id, stage, at: nowStamp(), byName: user.name, clientId: newId('cl'), taskId: newId('t') })
    toast(stage === 'won' ? `${lead.company} is now a client. Recruitment has a hand-over task.` : `Moved to ${stageInfo(stage).label}`)
  }

  function done() {
    if (!lead) return
    dispatch({ type: 'logActivity', target: { kind: 'lead', id: lead.id }, kind: 'note', text: `Done: ${lead.nextStep}`, id: newId('a'), at: nowStamp(), byName: user.name })
    dispatch({ type: 'setNextStep', leadId: lead.id, nextStep: '', nextDue: '' })
    setEditing(true)
  }

  return (
    <>
      <Stack.Screen options={{ title: lead.company }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CompanyTile name={lead.company} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{lead.company}</Text>
            <Text style={ui.subtitle}>{[lead.sector, lead.city].filter(Boolean).join(' · ')}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              <StagePill stage={lead.stage} />
              {lead.hot && <Pill label="Hot" tone="amber" />}
              <Pill label={lead.handedOverBy ? `From ${lead.handedOverBy}` : lead.source} />
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          {!!lead.contact.phone && (
            <Button label="Call" style={{ flex: 1 }} icon={<Feather name="phone" size={15} color={colors.ink} />}
              onPress={() => dial(lead.contact.phone, lead.contact.name)} />
          )}
          {!!lead.contact.email && (
            <Button label="Email" style={{ flex: 1 }} icon={<Feather name="mail" size={15} color={colors.ink} />}
              onPress={() => router.push({ pathname: '/compose', params: { to: lead.contact.email } })} />
          )}
          {canEdit && <Button label={lead.hot ? 'Hot' : 'Mark hot'} style={{ flex: 1 }} accessibilityState={{ selected: lead.hot }}
            icon={<Feather name="zap" size={15} color={lead.hot ? '#EA580C' : colors.ink} />}
            onPress={() => dispatch({ type: 'toggleHot', leadId: lead.id })} />}
        </View>

        {!canEdit && (
          <View style={[s.banner, { backgroundColor: tones.blue.bg }]}>
            <Feather name="lock" size={15} color={tones.blue.fg} />
            <Text style={[s.bannerText, { color: tones.blue.fg, fontWeight: '500' }]}>{PERMISSION_DENIED['leads.edit']} {owner ? `${owner.name} is looking after it.` : ''}</Text>
          </View>
        )}

        {client && (
          <Pressable disabled={!canEdit} onPress={() => router.push(`/client/${client.id}`)} style={[s.banner, { backgroundColor: tones.green.bg }]}>
            <Feather name="check-circle" size={16} color={tones.green.fg} />
            <Text style={[s.bannerText, { color: tones.green.fg }]}>Won {lead.closedAt}.{canEdit ? ' Open the client record' : ' Now a client of Sales.'}</Text>
            <Feather name="chevron-right" size={16} color={tones.green.fg} />
          </Pressable>
        )}
        {lead.stage === 'lost' && (
          <View style={[s.banner, { backgroundColor: tones.red.bg }]}>
            <Feather name="x-circle" size={16} color={tones.red.fg} />
            <Text style={[s.bannerText, { color: tones.red.fg }]}>Lost {lead.closedAt}: {lead.lostReason}</Text>
          </View>
        )}

        {canEdit && (
          <View style={s.section}>
            <SectionHeader title="Stage" />
            <ChipRow options={LEAD_STAGES.map((x) => x.id)} value={lead.stage} onChange={move} label={(x) => stageInfo(x).label} />
          </View>
        )}

        {open && (
          <View style={s.section}>
            <SectionHeader title="Next step" action={canEdit ? (lead.nextStep ? 'Change' : 'Add') : undefined} onAction={() => setEditing(true)} />
            <Card style={{ padding: 16 }}>
              {lead.nextStep ? (
                <>
                  <Text style={ui.title}>{lead.nextStep}</Text>
                  <Text style={[ui.subtitle, lead.nextDue <= TODAY && { color: '#B91C1C' }]}>{dueText(lead)}</Text>
                  {canEdit && <Button label="Mark done" style={{ marginTop: 12 }} icon={<Feather name="check" size={15} color={colors.ink} />} onPress={done} />}
                </>
              ) : (
                <Text style={[ui.subtitle, { color: '#B45309' }]}>{canEdit ? 'No next step. Every open lead needs one.' : 'Sales hasn’t set a next step yet.'}</Text>
              )}
            </Card>
          </View>
        )}

        {(open || state.proposals.some((p) => p.leadId === lead.id)) && <SlaSection lead={lead} />}

        <View style={s.section}>
          <SectionHeader title="Details" />
          <Card>
            <Row label="Contact" value={`${lead.contact.name}${lead.contact.title ? `, ${lead.contact.title}` : ''}`} first />
            {!!lead.contact.email && <Row label="Email" value={lead.contact.email} />}
            <Row label="Phone" value={lead.contact.phone || 'No number yet'} />
            <Row label="Roles" value={lead.roles || '—'} />
            <Row label="Expected fee" value={`${randCompact(lead.value)} (${Math.round(stageInfo(lead.stage).probability * 100)}% likely)`} />
            <Row label="Created" value={lead.createdAt} />
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title={`Owner · ${owner?.name ?? 'Unassigned'}`} />
          {canEdit && <ChipRow options={SALES_TEAM.map((r) => r.id)} value={lead.ownerId} label={(rid) => SALES_TEAM.find((r) => r.id === rid)!.name.split(' ')[0]!}
            onChange={(rid) => { dispatch({ type: 'assignLead', leadId: lead.id, ownerId: rid, at: nowStamp(), byName: user.name }); toast(`Assigned to ${repOf(rid)?.name}`) }} />}
        </View>

        <Timeline target={{ kind: 'lead', id: lead.id }} activity={lead.activity} />
      </ScrollView>
      <NextStepSheet lead={lead} visible={editing} onClose={() => setEditing(false)} />
      <ConfirmSheet visible={!!confirming} onClose={() => setConfirming(null)} onConfirm={() => confirming && apply(confirming)}
        title={confirming === 'won' ? `Mark ${lead.company} as won?` : `Reopen ${lead.company}?`}
        action={confirming === 'won' ? 'Mark won' : 'Reopen'}
        message={confirming === 'won'
          ? `The SLA is signed. ${lead.company} becomes a client, and you get a task to hand it over to Recruitment.`
          : `It goes back to ${confirming ? stageInfo(confirming).label : ''}. The client record and hand-over task made when it was won are removed.`} />
      <LostSheet visible={losing} onClose={() => setLosing(false)} onPick={(reason) => {
        dispatch({ type: 'moveLead', leadId: lead.id, stage: 'lost', at: nowStamp(), byName: user.name, lostReason: reason })
        setLosing(false)
        toast('Marked as lost')
      }} />
    </>
  )
}

function Row({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <View style={[ui.row, !first && ui.rowDivider]}>
      <Text style={[ui.subtitle, { width: 96, marginTop: 0 }]}>{label}</Text>
      <Text style={[s.value, { flex: 1 }]} selectable>{value}</Text>
    </View>
  )
}

function NextStepSheet({ lead, visible, onClose }: { lead: Lead; visible: boolean; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [text, setText] = useState(lead.nextStep)
  const [due, setDue] = useState(lead.nextDue || TODAY)
  const [time, setTime] = useState(lead.nextTime ?? '')
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(due) && !Number.isNaN(Date.parse(due))
  const timeOk = !time || /^\d{2}:\d{2}$/.test(time)
  const valid = !!text.trim() && dateOk && timeOk

  function save() {
    if (!valid) return
    dispatch({ type: 'setNextStep', leadId: lead.id, nextStep: text.trim(), nextDue: due, nextTime: time || undefined })
    toast('Next step saved')
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={() => { setText(lead.nextStep); setDue(lead.nextDue || TODAY); setTime(lead.nextTime ?? '') }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Next step</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!valid}><Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>Save</Text></Pressable>
        </View>
        <View style={{ padding: 16, gap: 14 }}>
          <View>
            <Text style={fields.label}>What happens next</Text>
            <TextInput maxLength={LIMITS.short} value={text} onChangeText={setText} placeholder="e.g. Send revised rates" placeholderTextColor={colors.placeholder} style={fields.input} autoFocus />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1.4 }}>
              <Text style={fields.label}>Due (YYYY-MM-DD)</Text>
              <TextInput maxLength={10} value={due} onChangeText={(v) => setDue(v.replace(/[^\d-]/g, ''))} style={fields.input} keyboardType="numbers-and-punctuation" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={fields.label}>Time (optional)</Text>
              <TextInput maxLength={5} value={time} onChangeText={(v) => setTime(v.replace(/[^\d:]/g, ''))} placeholder="10:00" placeholderTextColor={colors.placeholder} style={fields.input} keyboardType="numbers-and-punctuation" />
            </View>
          </View>
          {!dateOk && <Text style={{ color: '#B91C1C', fontSize: 12 }}>Enter the date as YYYY-MM-DD.</Text>}
          {!timeOk && <Text style={{ color: '#B91C1C', fontSize: 12 }}>Enter the time as HH:MM.</Text>}
        </View>
      </SafeAreaView>
    </Modal>
  )
}

function LostSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (reason: string) => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Why was it lost?</Text>
          <View style={{ width: 44 }} />
        </View>
        <Text style={[ui.subtitle, { padding: 16, paddingBottom: 4 }]}>The reason helps the team see patterns. You can reopen the lead later.</Text>
        {LOST_REASONS.map((r, i) => (
          <Pressable key={r} onPress={() => onPick(r)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>{r}</Text>
            <Feather name="chevron-right" size={16} color={colors.placeholder} />
          </Pressable>
        ))}
      </SafeAreaView>
    </Modal>
  )
}

const s = StyleSheet.create({
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  section: { marginTop: 20 },
  value: { fontSize: 13.5, color: colors.ink },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginTop: 14 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
})
