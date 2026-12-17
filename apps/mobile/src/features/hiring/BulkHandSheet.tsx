import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { DEFAULT_SALES_OWNER, expectedValue, planBulkHandoff, type BulkMode } from '@shared/scout'
import { SALES_TEAM } from '@shared/sales-data'
import { colors } from '@shared/theme'
import type { JobSignal } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Avatar, Card, styles as ui } from '../../components/ui'
import { ChipRow, fields } from '../../components/kit'
import { newId, nowStamp } from '../sales/ids'
import { LIMITS } from '@shared/limits'

const MODES = ['Share across the team', 'All to one rep'] as const

/** Hand several companies to Sales at once. Each rep gets one email with every company's details. */
export function BulkHandSheet({ signals, visible, onClose, onDone }: { signals: JobSignal[]; visible: boolean; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [modeLabel, setModeLabel] = useState<(typeof MODES)[number]>(MODES[0])
  const [owner, setOwner] = useState(DEFAULT_SALES_OWNER)
  const [team, setTeam] = useState<string[]>(SALES_TEAM.map((r) => r.id))
  const [note, setNote] = useState('')
  const mode: BulkMode = modeLabel === MODES[1] ? { kind: 'one', ownerId: owner } : { kind: 'spread', ownerIds: team }
  const plan = planBulkHandoff(signals, mode, state.leads)
  const reps = SALES_TEAM.filter((r) => signals.some((s) => plan[s.id] === r.id))

  function send() {
    if (!reps.length) return
    dispatch({
      type: 'handSignalsToSales', at: nowStamp(), by: user.role, byName: user.name, note,
      items: signals.filter((s) => plan[s.id]).map((s) => ({ signalId: s.id, leadId: newId('ld'), ownerId: plan[s.id]! })),
      mailIds: Object.fromEntries(reps.map((r) => [r.id, newId('m')])),
    })
    toast(`${signals.length} handed to ${reps.length === 1 ? reps[0]!.name : `${reps.length} reps`}. Each got an email.`)
    onDone()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Hand {signals.length} to Sales</Text>
          <Pressable onPress={send} hitSlop={10} disabled={!reps.length}><Text style={[ui.link, { color: reps.length ? colors.link : colors.placeholder }]}>Send</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <ChipRow options={MODES} value={modeLabel} onChange={setModeLabel} />
          {modeLabel === MODES[1] ? (
            <View>
              <Text style={fields.label}>Sales rep</Text>
              <ChipRow options={SALES_TEAM.map((r) => r.id)} value={owner} onChange={setOwner} label={(id) => SALES_TEAM.find((r) => r.id === id)!.name} />
            </View>
          ) : (
            <View>
              <Text style={fields.label}>Share with</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SALES_TEAM.map((r) => {
                  const on = team.includes(r.id)
                  return (
                    <Pressable key={r.id} onPress={() => setTeam(on ? team.filter((x) => x !== r.id) : [...team, r.id])} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
                      style={{ paddingHorizontal: 12, height: 34, borderRadius: 10, justifyContent: 'center', borderWidth: 1, borderColor: on ? colors.ink : colors.border, backgroundColor: on ? colors.ink : colors.surface }}>
                      <Text style={{ fontSize: 13, color: on ? '#fff' : colors.ink, fontWeight: '600' }}>{r.name}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
          )}
          <Card>
            {reps.length === 0 && <Text style={[ui.subtitle, { padding: 14, color: '#B45309' }]}>Pick at least one rep.</Text>}
            {reps.map((r, i) => {
              const mine = signals.filter((s) => plan[s.id] === r.id)
              return (
                <View key={r.id} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
                  <Avatar initials={r.initials} color={r.color} size={28} />
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title}>{r.name} · {mine.length}</Text>
                    <Text style={ui.subtitle}>{mine.map((s) => `${s.company} (${expectedValue(s)})`).join(', ')}</Text>
                  </View>
                </View>
              )
            })}
          </Card>
          <View>
            <Text style={fields.label}>Note to the reps (optional)</Text>
            <TextInput maxLength={LIMITS.message} value={note} onChangeText={setNote} multiline placeholder="e.g. Call the urgent ones before 12:00" placeholderTextColor={colors.placeholder} style={[fields.input, { minHeight: 70, textAlignVertical: 'top' }]} />
          </View>
          <Text style={ui.subtitle}>Each rep gets the leads in their list and one email with every company's contact, phone, link and why now.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
