import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { BOARD_FIELDS, boardErrors, boardMin, newBoardEntry } from '@shared/leaderboard'
import { SALES_PERIODS, type BoardEntry, type SalesPeriod } from '@shared/sales'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useUser } from '../../auth/session'
import { Button, styles as ui } from '../../components/ui'
import { ChipRow, fields } from '../../components/kit'
import { newId } from '../sales/ids'
import { LIMITS } from '@shared/limits'

/** Managers add someone to the Sales leaderboard, or change or remove them. Mounted only while open. */
export function BoardSheet({ entry, onClose }: { entry?: BoardEntry; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [draft, setDraft] = useState<BoardEntry>(() => entry ?? newBoardEntry(newId('rep'), '', '', state.board.length))
  const [period, setPeriod] = useState<SalesPeriod>('December')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const valid = boardErrors(draft, state.board).length === 0
  const errors = draft.rep.name ? boardErrors(draft, state.board) : []

  const setName = (name: string) => setDraft((d) => ({ ...d, rep: { ...d.rep, name, initials: newBoardEntry('', name, '', 0).rep.initials } }))
  const setStat = (key: keyof BoardEntry['stats'][SalesPeriod], v: string) =>
    setDraft((d) => ({ ...d, stats: { ...d.stats, [period]: { ...d.stats[period], [key]: Number(v.replace(/\D/g, '')) || 0 } } }))

  function save() {
    if (!valid) return
    const clean = { ...draft, rep: { ...draft.rep, name: draft.rep.name.trim(), team: draft.rep.team.trim() || 'Sales' } }
    dispatch({ type: entry ? 'boardUpdate' : 'boardAdd', entry: clean, by: user.role })
    toast(entry ? `${clean.rep.name} updated` : `${clean.rep.name} added to the leaderboard`)
    onClose()
  }
  function remove() {
    dispatch({ type: 'boardRemove', id: draft.rep.id, by: user.role })
    toast(`${draft.rep.name} removed from the leaderboard`)
    onClose()
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{entry ? 'Edit person' : 'Add to leaderboard'}</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!valid}>
            <Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>{entry ? 'Save' : 'Add'}</Text>
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            <View>
              <Text style={fields.label}>Name</Text>
              <TextInput maxLength={LIMITS.name} value={draft.rep.name} onChangeText={setName} placeholder="e.g. Lerato Mokoena" placeholderTextColor={colors.placeholder} style={fields.input} />
            </View>
            <View>
              <Text style={fields.label}>Team</Text>
              <TextInput maxLength={LIMITS.short} value={draft.rep.team} onChangeText={(team) => setDraft((d) => ({ ...d, rep: { ...d.rep, team } }))} placeholder="Sales Team A" placeholderTextColor={colors.placeholder} style={fields.input} />
            </View>
            <View>
              <Text style={fields.label}>Numbers for</Text>
              <ChipRow options={SALES_PERIODS} value={period} onChange={setPeriod} />
            </View>
            {BOARD_FIELDS.map((f) => (
              <View key={f.key}>
                <Text style={fields.label}>{f.label}</Text>
                <TextInput maxLength={LIMITS.money} value={String(draft.stats[period][f.key])} onChangeText={(v) => setStat(f.key, v)} keyboardType="number-pad"
                  accessibilityLabel={`${f.label}, ${period}`} style={fields.input} />
                {f.neverDown && entry && <Text style={[ui.subtitle, { fontSize: 12 }]}>Can't go below {boardMin(state.board, draft.rep.id, period, f.key)}</Text>}
              </View>
            ))}
            {errors.length > 0 && <Text style={{ color: '#B91C1C', fontSize: 12.5 }}>{errors.join(' ')}</Text>}
            <Text style={ui.subtitle}>The CRM fills these in from won leads and logged calls. Changes here correct the board for everyone.</Text>
            {entry && (confirmRemove
              ? <View style={{ gap: 8 }}>
                  <Text style={{ color: '#B91C1C', fontSize: 13 }}>Remove {entry.rep.name} from the leaderboard?</Text>
                  <Button label="Yes, remove" onPress={remove} />
                </View>
              : <Button label="Remove from leaderboard" icon={<Feather name="trash-2" size={15} color={colors.text} />} onPress={() => setConfirmRemove(true)} />)}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
