import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { LIMITS } from '@shared/limits'
import { can } from '@shared/permissions'
import { colors } from '@shared/theme'
import { recordingPath, recordingSize } from '@shared/dialler'
import { CALL_TAGS, clockDuration, deleteBlockers, departmentLabel, onHold, shortDate, type CallLogEntry } from '@shared/call-records'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, Card, styles as ui } from '../../components/ui'
import { TextBox, fields } from '../../components/kit'
import { nowStamp } from '../sales/ids'

/** One call on the phone: details, recording, tags, flag, note, archive and (managers) delete. */
export function CallRecordSheet({ call: c, onClose }: { call: CallLogEntry; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [note, setNote] = useState(c.note)
  const [reason, setReason] = useState('')
  const actor = () => ({ by: user.role, byName: user.name, at: nowStamp() })
  const canDelete = can(user.role, 'calls.delete') && c.archived
  const blockers = deleteBlockers(state.callLog, [c.id], reason, user.role)
  const rows: [string, string][] = [
    ['When', `${shortDate(c.date)} at ${c.time}`],
    ['Extension', `${c.ext} · ${c.staffName} (${departmentLabel(c.department)})`],
    ['Direction', c.direction],
    ['Contact', [c.party, c.company].filter(Boolean).join(' · ')],
    ['Number', c.number],
    ['Duration', c.duration ? clockDuration(c.duration) : 'Not answered'],
    ['Outcome', c.outcome ?? '–'],
    ['Recording', c.recorded ? `${recordingPath({ id: c.id, date: c.date })} · ${recordingSize(c.duration)}` : 'None'],
  ]
  function save() {
    if (note !== c.note) { dispatch({ type: 'callLogNote', id: c.id, note, ...actor() }); toast('Note saved') }
    onClose()
  }
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Close</Text></Pressable>
          <Text style={ui.title}>Call record</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={ui.link}>Save</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Card>
            {rows.map(([k, v], i) => (
              <View key={k} style={[ui.row, { paddingVertical: 9 }, i > 0 && ui.rowDivider]}>
                <Text style={[ui.subtitle, { width: 86, marginTop: 0 }]}>{k}</Text>
                <Text style={[ui.title, { flex: 1, fontSize: 13.5 }]}>{v}</Text>
              </View>
            ))}
          </Card>
          <View>
            <Text style={fields.label}>Tags</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CALL_TAGS.map((t) => {
                const on = c.tags.includes(t)
                return (
                  <Pressable key={t} onPress={() => dispatch({ type: 'callLogTag', id: c.id, tag: t, ...actor() })} accessibilityState={{ selected: on }}
                    style={{ height: 34, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center', borderWidth: 1, borderColor: on ? colors.ink : colors.borderStrong, backgroundColor: on ? colors.ink : colors.surface }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: on ? '#fff' : colors.text }}>{t}</Text>
                  </Pressable>
                )
              })}
            </View>
            {onHold(c) && <Text style={[ui.subtitle, { color: '#92400E', marginTop: 6 }]}>On hold: can't be deleted while tagged Keep or Dispute.</Text>}
          </View>
          <View>
            <Text style={fields.label}>Note</Text>
            <TextBox value={note} onChangeText={setNote} maxLength={LIMITS.note} placeholder="What should others know about this call?" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label={c.flagged ? 'Clear flag' : 'Flag for review'} style={{ flex: 1 }} onPress={() => dispatch({ type: 'callLogFlag', ids: [c.id], flagged: !c.flagged, ...actor() })} />
            <Button label={c.archived ? 'Restore' : 'Archive'} style={{ flex: 1 }} onPress={() => { dispatch({ type: 'callLogArchive', ids: [c.id], archived: !c.archived, ...actor() }); toast(c.archived ? 'Call restored' : 'Call archived'); onClose() }} />
          </View>
          {canDelete && (
            <View style={{ gap: 8, marginTop: 6 }}>
              <Text style={fields.label}>Delete for good</Text>
              <TextInput value={reason} onChangeText={setReason} maxLength={LIMITS.short} placeholder="Reason, e.g. past retention period" placeholderTextColor={colors.placeholder} style={fields.input} />
              {blockers.filter((b) => !b.startsWith('Say why')).map((b) => <Text key={b} style={[ui.subtitle, { color: '#B91C1C' }]}>{b}</Text>)}
              <Button label="Delete call and recording" style={{ borderColor: '#FECACA' }} disabled={blockers.length > 0}
                onPress={() => { dispatch({ type: 'callLogDelete', ids: [c.id], reason, ...actor() }); toast('Call deleted'); onClose() }} />
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
