import { useEffect, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Stack, useLocalSearchParams } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { clock, dayLabel, durationLabel, lineAt } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { CallRecord } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card, SectionHeader, styles as ui } from '../../components/ui'
import { TextBox } from '../../components/kit'
import { LinkChips } from '../../components/LinkChips'
import { DIRECTION_ICON } from './CallsScreen'
import { recordingPath, recordingSize, recordingState } from '@shared/dialler'
import { useCall } from '../../calls/CallProvider'

export function CallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useRecruitment()
  const call = state.calls.find((c) => c.id === id)
  if (!call) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Call not found.</Text></View>
  return <Detail key={call.id} c={call} />
}

function Detail({ c }: { c: CallRecord }) {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const { dial } = useCall()
  const [notes, setNotes] = useState(c.notes)
  const [added, setAdded] = useState<string[]>([])

  return (
    <>
      <Stack.Screen options={{ title: 'Call' }} />
      <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
        <View>
          <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>{c.contact}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Feather name={DIRECTION_ICON[c.direction]} size={13} color={colors.textMuted} />
            <Text style={[ui.subtitle, { marginTop: 0 }]}>{c.direction} · {dayLabel(c.date)} at {c.time} · {durationLabel(c.duration)}</Text>
          </View>
        </View>
        <LinkChips links={c.links} />
        {!!c.number && <Button label="Call back" variant="primary" icon={<Feather name="phone" size={15} color="#fff" />}
          onPress={() => dial(c.number, c.contact)} />}

        {recordingState(c) === 'ready' ? <Player c={c} /> : recordingState(c) === 'processing' ? (
          <Card style={{ padding: 16, gap: 8 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Feather name="loader" size={16} color="#4F46E5" />
              <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.ink }}>Recording saved. Transcript and summary are being prepared.</Text>
            </View>
            <StorageLine c={c} />
          </Card>
        ) : (
          <Card style={{ padding: 16, flexDirection: 'row', gap: 10 }}>
            <Feather name="shield" size={16} color={colors.textMuted} />
            <Text style={[ui.subtitle, { flex: 1, marginTop: 0, fontSize: 13 }]}>
              {recordingState(c) === 'missed' ? 'Missed call. Nothing was recorded.' : 'Not recorded. Recording was stopped during the call, so only your notes are kept.'}
            </Text>
          </Card>
        )}

        {c.summary && (
          <View>
            <SectionHeader title="Summary" />
            <Card style={{ padding: 16, gap: 12 }}>
              <Text style={{ fontSize: 14, lineHeight: 21, color: colors.text }}>{c.summary}</Text>
              {c.actions?.map((a) => (
                <View key={a} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ flex: 1, fontSize: 13.5, color: colors.ink }}>{a}</Text>
                  <Pressable disabled={added.includes(a)} hitSlop={8}
                    onPress={() => { dispatch({ type: 'addTask', id: `t-${Date.now()}`, task: { title: a, due: TODAY, priority: 'Normal', links: c.links } }); setAdded([...added, a]); toast('Added to today\'s tasks') }}>
                    <Text style={[ui.link, added.includes(a) && { color: colors.placeholder }]}>{added.includes(a) ? 'Added' : 'Add task'}</Text>
                  </Pressable>
                </View>
              ))}
            </Card>
          </View>
        )}

        <View>
          <SectionHeader title="Your notes" />
          <TextBox value={notes} onChangeText={setNotes} placeholder="Add notes from this call" />
          <Button label="Save notes" variant="primary" disabled={notes === c.notes} style={{ marginTop: 8, opacity: notes === c.notes ? 0.4 : 1 }}
            onPress={() => { dispatch({ type: 'saveCallNotes', callId: c.id, notes }); toast('Notes saved') }} />
        </View>
      </ScrollView>
    </>
  )
}

/** Recording with a synced transcript. Audio comes from the phone system once connected. */
function Player({ c }: { c: CallRecord }) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const transcript = c.transcript ?? []
  const current = lineAt(transcript, pos)

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setPos((p) => {
      if (p + 1 >= c.duration) { setPlaying(false); return c.duration }
      return p + 1
    }), 1000)
    return () => clearInterval(t)
  }, [playing, c.duration])

  return (
    <Card>
      <View style={[ui.row, { gap: 10 }]}>
        <Pressable onPress={() => { if (pos >= c.duration) setPos(0); setPlaying(!playing) }} accessibilityLabel={playing ? 'Pause' : 'Play'}
          style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name={playing ? 'pause' : 'play'} size={17} color="#fff" style={playing ? undefined : { marginLeft: 2 }} />
        </Pressable>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: '#ECEAE6' }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.accent, width: `${(pos / c.duration) * 100}%` }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={ui.subtitle}>{clock(pos)}</Text>
            <Text style={ui.subtitle}>{clock(c.duration)}</Text>
          </View>
          <StorageLine c={c} />
        </View>
      </View>
      <View style={[ui.rowDivider, { paddingVertical: 6 }]}>
        {transcript.map((l, i) => (
          <Pressable key={l.at} onPress={() => setPos(l.at)}
            style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: i === current ? colors.accentSoft : 'transparent' }}>
            <Text style={[ui.subtitle, { width: 34, marginTop: 2 }]}>{clock(l.at)}</Text>
            <Text style={{ flex: 1, fontSize: 13.5, lineHeight: 20, color: colors.text }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{l.speaker}: </Text>{l.text}
            </Text>
          </Pressable>
        ))}
      </View>
    </Card>
  )
}

function StorageLine({ c }: { c: CallRecord }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Feather name="hard-drive" size={12} color={colors.textMuted} />
      <Text style={{ flex: 1, fontSize: 11.5, color: colors.textMuted }}>Saved to CRM storage · {recordingPath(c)} · {recordingSize(c.duration)}</Text>
    </View>
  )
}
