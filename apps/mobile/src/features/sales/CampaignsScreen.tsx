import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { OPEN_STAGES, audienceOf, campaignProblem, emptyCampaign, personalise, rate, stageInfo, type CampaignInput } from '@shared/sales'
import { can } from '@shared/permissions'
import { colors, tones, type Tone } from '@shared/theme'
import type { Campaign, CampaignStatus, LeadStage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, styles as ui } from '../../components/ui'
import { TextBox, fields } from '../../components/kit'
import { activityWhen, newId, nowStamp } from './ids'
import { LIMITS } from '@shared/limits'

const STATUS_TONE: Record<CampaignStatus, Tone> = { Draft: 'neutral', Scheduled: 'amber', Sent: 'green' }
const AUDIENCE_STAGES: LeadStage[] = [...OPEN_STAGES, 'won', 'lost']

export function CampaignsScreen() {
  const { state } = useRecruitment()
  const user = useUser()
  const [editing, setEditing] = useState<{ id: string; input: CampaignInput } | null>(null)
  const canSend = can(user.role, 'campaigns.send')

  function open(c?: Campaign) {
    if (c) setEditing({ id: c.id, input: { name: c.name, subject: c.subject, body: c.body, audience: c.audience } })
    else setEditing({ id: newId('cmp'), input: emptyCampaign(state.account.signature) })
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={ui.subtitle}>Personal emails to groups of leads and clients. Everyone gets an unsubscribe link, and anyone who opted out is skipped.</Text>
      {canSend && <Button label="New campaign" variant="primary" style={{ marginTop: 14 }} icon={<Feather name="plus" size={15} color="#fff" />} onPress={() => open()} />}
      <View style={{ gap: 10, marginTop: 14 }}>
        {state.campaigns.map((c) => (
          <Pressable key={c.id} onPress={() => c.status !== 'Sent' && canSend && open(c)} disabled={c.status === 'Sent' || !canSend}>
            <Card style={{ padding: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[ui.title, { flex: 1 }]} numberOfLines={1}>{c.name}</Text>
                <Pill label={c.status} tone={STATUS_TONE[c.status]} />
              </View>
              <Text style={ui.subtitle} numberOfLines={1}>{c.subject || 'No subject yet'}</Text>
              {c.status === 'Sent' && (
                <View style={{ flexDirection: 'row', gap: 16, marginTop: 10 }}>
                  <Metric label="Sent" value={String(c.recipients)} />
                  <Metric label="Opened" value={`${rate(c.opened, c.recipients)}%`} />
                  <Metric label="Replied" value={`${rate(c.replied, c.recipients)}%`} />
                  <Text style={[ui.subtitle, { marginLeft: 'auto', alignSelf: 'flex-end' }]}>{c.sendAt ? activityWhen(c.sendAt) : ''}</Text>
                </View>
              )}
              {c.status === 'Scheduled' && <Text style={[ui.subtitle, { marginTop: 6 }]}>Goes to {c.recipients} people · {c.sendAt?.replace('T', ' ')}</Text>}
              {c.status === 'Draft' && <Text style={[ui.subtitle, { marginTop: 6 }]}>{audienceOf(state, c.audience).length} people match · tap to edit</Text>}
            </Card>
          </Pressable>
        ))}
      </View>
      {editing && <CampaignSheet key={editing.id} id={editing.id} initial={editing.input} isNew={!state.campaigns.some((c) => c.id === editing.id)} onClose={() => setEditing(null)} />}
    </ScrollView>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>{value}</Text>
      <Text style={[ui.subtitle, { marginTop: 0 }]}>{label}</Text>
    </View>
  )
}

function CampaignSheet({ id, initial, isNew, onClose }: { id: string; initial: CampaignInput; isNew: boolean; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [c, setC] = useState<CampaignInput>(initial)
  const [confirming, setConfirming] = useState(false)
  const people = audienceOf(state, c.audience)
  const problem = campaignProblem(c) ?? (people.length === 0 ? 'Pick who it goes to: nobody matches yet.' : null)
  const sample = people[0]

  function toggleStage(st: LeadStage) {
    const stages = c.audience.stages.includes(st) ? c.audience.stages.filter((x) => x !== st) : [...c.audience.stages, st]
    setC({ ...c, audience: { ...c.audience, stages } })
    setConfirming(false)
  }

  function save() {
    dispatch({ type: 'saveCampaign', campaign: c, id, ownerId: state.userId })
    toast('Draft saved')
    onClose()
  }

  function send() {
    if (problem) return
    if (!confirming) return setConfirming(true)
    dispatch({ type: 'saveCampaign', campaign: c, id, ownerId: state.userId })
    dispatch({ type: 'sendCampaign', campaignId: id, at: nowStamp(), by: user.role, byName: user.name })
    toast(`Sent to ${people.length} people`)
    onClose()
  }

  function remove() {
    dispatch({ type: 'deleteCampaign', campaignId: id })
    toast('Draft deleted')
    onClose()
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{isNew ? 'New campaign' : 'Edit campaign'}</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={ui.link}>Save</Text></Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            <View>
              <Text style={fields.label}>Name (only you see this)</Text>
              <TextInput maxLength={LIMITS.name} value={c.name} onChangeText={(name) => setC({ ...c, name })} placeholder="e.g. January staffing check-in" placeholderTextColor={colors.placeholder} style={fields.input} />
            </View>
            <View>
              <Text style={fields.label}>Goes to leads in these stages</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {AUDIENCE_STAGES.map((st) => {
                  const on = c.audience.stages.includes(st)
                  return (
                    <Pressable key={st} onPress={() => toggleStage(st)} style={[s.chip, on && s.chipOn]} accessibilityState={{ selected: on }}>
                      {on && <Feather name="check" size={13} color="#fff" />}
                      <Text style={[s.chipText, on && { color: '#fff' }]}>{stageInfo(st).label}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
            <View style={s.switchRow}>
              <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>Also send to current clients</Text>
              <Switch value={c.audience.clients} onValueChange={(clients) => { setC({ ...c, audience: { ...c.audience, clients } }); setConfirming(false) }} />
            </View>
            <View>
              <Text style={fields.label}>Only this sector (optional)</Text>
              <TextInput maxLength={LIMITS.short} value={c.audience.sector} onChangeText={(sector) => { setC({ ...c, audience: { ...c.audience, sector } }); setConfirming(false) }} placeholder="e.g. Logistics" placeholderTextColor={colors.placeholder} style={fields.input} />
            </View>
            <View style={[s.count, { backgroundColor: people.length ? tones.blue.bg : tones.amber.bg }]}>
              <Feather name="users" size={15} color={people.length ? tones.blue.fg : tones.amber.fg} />
              <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: people.length ? tones.blue.fg : tones.amber.fg }}>
                {people.length ? `${people.length} people: ${people.slice(0, 3).map((p) => p.company).join(', ')}${people.length > 3 ? '…' : ''}` : 'Nobody matches yet'}
              </Text>
            </View>
            <View>
              <Text style={fields.label}>Subject</Text>
              <TextInput maxLength={LIMITS.subject} value={c.subject} onChangeText={(subject) => setC({ ...c, subject })} placeholder="e.g. Staffing for the new year, {{company}}" placeholderTextColor={colors.placeholder} style={fields.input} />
            </View>
            <View>
              <Text style={fields.label}>Message</Text>
              <TextBox value={c.body} onChangeText={(body) => setC({ ...c, body })} style={{ minHeight: 180 }} />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                {['{{first_name}}', '{{company}}'].map((tag) => (
                  <Pressable key={tag} onPress={() => setC({ ...c, body: insertTag(c.body, tag, state.account.signature) })} style={s.tag}>
                    <Text style={s.tagText}>+ {tag}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            {sample && !!c.body.trim() && (
              <View>
                <Text style={fields.label}>Preview for {sample.name}, {sample.company}</Text>
                <Card style={{ padding: 14, backgroundColor: colors.canvas }}>
                  <Text style={ui.title}>{personalise(c.subject, sample) || 'No subject'}</Text>
                  <Text style={{ fontSize: 13.5, color: colors.text, marginTop: 8, lineHeight: 19 }}>{personalise(c.body, sample)}</Text>
                </Card>
              </View>
            )}
            {problem && <Text style={{ color: '#B45309', fontSize: 12.5 }}>{problem}</Text>}
            <Button label={confirming ? `Yes, send to ${people.length} people now` : 'Send now'} variant="primary" onPress={send} disabled={!!problem}
              style={[problem && { opacity: 0.4 }, confirming && { backgroundColor: '#B91C1C' }]} icon={<Feather name="send" size={15} color="#fff" />} />
            {confirming && <Text style={[ui.subtitle, { textAlign: 'center' }]}>Emails go out straight away and can't be recalled.</Text>}
            {!isNew && <Button label="Delete draft" onPress={remove} icon={<Feather name="trash-2" size={15} color="#B91C1C" />} />}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

/** Put a merge field just above the signature, or at the end. */
function insertTag(body: string, tag: string, signature: string): string {
  const i = signature ? body.lastIndexOf(signature) : -1
  if (i <= 0) return `${body}${tag}`
  return `${body.slice(0, i).replace(/\s*$/, '')} ${tag}\n\n${body.slice(i)}`
}

const s = StyleSheet.create({
  chip: { height: 34, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, padding: 12 },
  tag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1EFEB' },
  tagText: { fontSize: 12, fontWeight: '600', color: colors.text },
})
