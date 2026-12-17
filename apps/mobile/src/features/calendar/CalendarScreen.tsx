import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { EVENT_COLOURS, addDays, dayLabel, dayNumber, eventsOn, relativeDay, shortDay, taskGroups, weekOf } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { CalendarEvent, Task } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { useUser } from '../../auth/session'
import { can } from '@shared/permissions'
import type { Role } from '@shared/types'
import { LIMITS } from '@shared/limits'

/** Where tapping an event goes: its interview, or the lead or client it's about. */
function openEvent(e: CalendarEvent, role: Role): string | null {
  if (e.interviewId) return can(role, 'candidates.view') ? `/interview/${e.interviewId}` : null
  const link = e.links.find((l) => l.kind === 'lead' || (l.kind === 'client' && can(role, 'leads.edit')))
  return link ? `/${link.kind}/${link.id}` : null
}

export function CalendarScreen() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const [day, setDay] = useState(TODAY)
  const [title, setTitle] = useState('')
  const [dueTomorrow, setDueTomorrow] = useState(false)
  const week = weekOf(day)
  const events = eventsOn(state, day)
  const role = useUser().role
  const isSales = !can(role, 'candidates.view')

  function addTask() {
    if (!title.trim()) return
    dispatch({ type: 'addTask', id: `t-${Date.now()}`, task: { title, due: dueTomorrow ? addDays(TODAY, 1) : TODAY, priority: 'Normal', links: [] } })
    setTitle('')
  }

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[ui.title, { flex: 1 }]}>{dayNumber(week[0]!)} – {dayLabel(week[6]!).slice(4)}</Text>
        {!week.includes(TODAY) && <Pressable onPress={() => setDay(TODAY)} hitSlop={8}><Text style={ui.link}>Today</Text></Pressable>}
        <Pressable accessibilityLabel="Previous week" onPress={() => setDay(addDays(day, -7))} style={s.navBtn}><Feather name="chevron-left" size={16} color={colors.ink} /></Pressable>
        <Pressable accessibilityLabel="Next week" onPress={() => setDay(addDays(day, 7))} style={s.navBtn}><Feather name="chevron-right" size={16} color={colors.ink} /></Pressable>
      </View>

      <View style={s.strip}>
        {week.map((d) => {
          const on = d === day
          const has = eventsOn(state, d).length > 0
          return (
            <Pressable key={d} onPress={() => setDay(d)} style={[s.day, on && { backgroundColor: colors.ink }]} accessibilityState={{ selected: on }}>
              <Text style={[s.dayName, on ? { color: '#fff' } : d === TODAY && { color: colors.accent }]}>{shortDay(d)}</Text>
              <Text style={[s.dayNum, on ? { color: '#fff' } : d === TODAY && { color: colors.accent }]}>{dayNumber(d)}</Text>
              <View style={[s.dot, { backgroundColor: has ? (on ? '#fff' : colors.accent) : 'transparent' }]} />
            </Pressable>
          )
        })}
      </View>

      <Card>
        {events.length === 0 && <Text style={[ui.subtitle, { padding: 24, textAlign: 'center' }]}>Nothing booked on {dayLabel(day)}</Text>}
        {events.map((e, i) => (
          <Pressable key={e.id} disabled={!openEvent(e, role)} onPress={() => { const to = openEvent(e, role); if (to) router.push(to as never) }}
            style={({ pressed }) => [ui.row, { alignItems: 'stretch' }, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <View style={{ width: 46 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>{e.start}</Text>
              <Text style={ui.subtitle}>{e.end}</Text>
            </View>
            <View style={{ width: 3, borderRadius: 2, backgroundColor: EVENT_COLOURS[e.kind] }} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{e.title}</Text>
              <Text style={[ui.subtitle, { color: colors.textMuted }]}>{e.with}</Text>
              {e.where && <Text style={ui.subtitle}>{e.where}</Text>}
            </View>
            {!!openEvent(e, role) && <Feather name="chevron-right" size={16} color={colors.placeholder} style={{ alignSelf: 'center' }} />}
          </Pressable>
        ))}
      </Card>

      <View style={{ marginTop: 22 }}>
        <SectionHeader title={`Tasks · ${state.tasks.filter((t) => !t.done).length} open`} {...(isSales ? {} : { action: 'Schedule interview', onAction: () => router.push('/interviews?schedule=1') })} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput maxLength={LIMITS.title} value={title} onChangeText={setTitle} onSubmitEditing={addTask} placeholder="Add a task" returnKeyType="done"
            placeholderTextColor={colors.placeholder} style={s.input} accessibilityLabel="New task" />
          <Pressable onPress={addTask} disabled={!title.trim()} accessibilityLabel="Add task" style={[s.add, !title.trim() && { opacity: 0.4 }]}>
            <Feather name="plus" size={18} color="#fff" />
          </Pressable>
        </View>
        <Pressable onPress={() => setDueTomorrow(!dueTomorrow)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <Feather name={dueTomorrow ? 'check-square' : 'square'} size={15} color={colors.textMuted} />
          <Text style={ui.subtitle}>Due tomorrow (otherwise today)</Text>
        </Pressable>

        {taskGroups(state.tasks, TODAY).map((g) => (
          <View key={g.label} style={{ marginTop: 14 }}>
            <Text style={[s.group, g.label === 'Overdue' && { color: '#B91C1C' }]}>{g.label.toUpperCase()}</Text>
            <Card>
              {g.tasks.map((t, i) => <TaskRow key={t.id} task={t} first={i === 0} onToggle={() => dispatch({ type: 'toggleTask', taskId: t.id })} />)}
            </Card>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

function TaskRow({ task: t, first, onToggle }: { task: Task; first: boolean; onToggle: () => void }) {
  return (
    <View style={[ui.row, { alignItems: 'flex-start' }, !first && ui.rowDivider]}>
      <Pressable onPress={onToggle} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: t.done }} accessibilityLabel={t.title}
        style={[s.check, t.done && { backgroundColor: '#15803D', borderColor: '#15803D' }]}>
        {t.done && <Feather name="check" size={13} color="#fff" />}
      </Pressable>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={[{ fontSize: 14, color: colors.ink }, t.done && { textDecorationLine: 'line-through', color: colors.textFaint }]}>{t.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Text style={ui.subtitle}>{relativeDay(t.due, TODAY)}</Text>
          {t.priority === 'High' && !t.done && <Pill label="High" tone="amber" />}
          <LinkChips links={t.links} />
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  navBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', gap: 4, marginVertical: 14 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
  dayName: { fontSize: 11, color: colors.textMuted },
  dayNum: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 4 },
  input: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, paddingHorizontal: 12, fontSize: 14, color: colors.ink },
  add: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  group: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, color: colors.textFaint, marginBottom: 6 },
  check: { width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: '#C9C5BD', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
})
