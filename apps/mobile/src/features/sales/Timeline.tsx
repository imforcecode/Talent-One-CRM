import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors } from '@shared/theme'
import type { ActivityTarget } from '@shared/sales'
import type { Activity, ActivityKind } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Card, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow, TextBox } from '../../components/kit'
import { activityWhen, newId, nowStamp } from './ids'

const ICON: Record<ActivityKind, React.ComponentProps<typeof Feather>['name']> = {
  note: 'edit-3', call: 'phone', email: 'mail', meeting: 'calendar', stage: 'flag', created: 'plus-circle',
}
const LOG_KINDS = ['note', 'call', 'meeting'] as const
const LOG_LABEL: Record<(typeof LOG_KINDS)[number], string> = { note: 'Note', call: 'Call', meeting: 'Meeting' }

/** Activity history with a box to log a note, call or meeting. */
export function Timeline({ target, activity }: { target: ActivityTarget; activity: Activity[] }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [kind, setKind] = useState<(typeof LOG_KINDS)[number]>('note')
  const [text, setText] = useState('')

  function save() {
    if (!text.trim()) return
    dispatch({ type: 'logActivity', target, kind, text: text.trim(), id: newId('a'), at: nowStamp(), byName: user.name })
    setText('')
    toast(`${LOG_LABEL[kind]} logged`)
  }

  return (
    <View style={{ marginTop: 22 }}>
      <SectionHeader title="Activity" />
      <Card style={{ padding: 14 }}>
        <ChipRow options={LOG_KINDS} value={kind} onChange={setKind} label={(k) => LOG_LABEL[k]} />
        <TextBox value={text} onChangeText={setText} placeholder={kind === 'note' ? 'What happened?' : `What was said on the ${kind}?`} style={{ minHeight: 76 }} />
        <Pressable onPress={save} disabled={!text.trim()} style={[s.save, !text.trim() && { opacity: 0.4 }]} accessibilityRole="button">
          <Text style={s.saveText}>Log {LOG_LABEL[kind].toLowerCase()}</Text>
        </Pressable>
      </Card>
      <Card style={{ marginTop: 10 }}>
        {activity.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing logged yet.</Text>}
        {activity.map((a, i) => (
          <View key={a.id} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
            <View style={s.icon}><Feather name={ICON[a.kind]} size={13} color={colors.text} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.text}>{a.text}</Text>
              <Text style={ui.subtitle}>{a.by} · {activityWhen(a.at)}</Text>
            </View>
          </View>
        ))}
      </Card>
    </View>
  )
}

const s = StyleSheet.create({
  icon: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#F1EFEB', alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 13.5, color: colors.ink, lineHeight: 19 },
  save: { marginTop: 10, height: 40, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontWeight: '600', fontSize: 13.5 },
})
