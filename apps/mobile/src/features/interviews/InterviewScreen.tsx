import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { RECOMMENDATIONS, averageScore, dayLabel, interviewParts, moveBlock, stageLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { Interview, Recommendation } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow, TextBox } from '../../components/kit'
import { MODE_ICON } from './InterviewsScreen'

export function InterviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useRecruitment()
  const iv = state.interviews.find((i) => i.id === id)
  if (!iv) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Interview not found.</Text></View>
  return <Detail key={iv.id} iv={iv} />
}

function Detail({ iv }: { iv: Interview }) {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const { candidate, job } = interviewParts(state, iv)
  const app = state.applications.find((a) => a.id === iv.applicationId)
  const [scores, setScores] = useState(iv.scorecard)
  const [notes, setNotes] = useState(iv.notes)
  const [rec, setRec] = useState<Recommendation | ''>(iv.recommendation ?? '')
  const ready = scores.every((s) => s.score > 0) && !!rec
  const avg = averageScore(scores)

  function save() {
    if (!ready || !rec) return
    dispatch({ type: 'saveScorecard', interviewId: iv.id, scorecard: scores, notes, recommendation: rec })
    const block = rec === 'Advance' ? moveBlock(state, iv.applicationId, 'submitted') : null
    if (block) toast(`Saved. ${block}`, 'warn')
    else toast(rec === 'Advance' ? `Saved. ${candidate.name.split(' ')[0]} moved to With client.` : 'Scorecard saved')
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Interview' }} />
      <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
        <Pressable onPress={() => router.push(`/candidate/${candidate.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar initials={candidate.initials} color={candidate.color} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>{candidate.name}</Text>
            <Text style={ui.subtitle}>{job.title} · {job.client}</Text>
          </View>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Pill label={iv.status} tone={iv.status === 'Completed' ? 'green' : iv.status === 'Cancelled' ? 'neutral' : 'blue'} />
          {app && <Pill label={stageLabel(app.stage)} tone="lavender" />}
        </View>

        <Card style={{ padding: 16, gap: 10 }}>
          <Info icon="clock" text={`${dayLabel(iv.date)} · ${iv.start}–${iv.end}`} />
          <Info icon={MODE_ICON[iv.mode]} text={iv.where} />
          <Info icon="users" text={iv.interviewers.join(', ')} />
        </Card>

        {iv.status === 'Scheduled' && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {iv.mode === 'Teams' && <Button label="Join on Teams" variant="primary" style={{ flex: 1 }} onPress={() => toast('Opening Microsoft Teams')} icon={<Feather name="video" size={15} color="#fff" />} />}
            <Button label="Cancel" style={{ flex: iv.mode === 'Teams' ? 0 : 1 }} onPress={() => { dispatch({ type: 'cancelInterview', interviewId: iv.id }); toast('Interview cancelled') }} />
          </View>
        )}

        {iv.status !== 'Cancelled' && (
          <View>
            <SectionHeader title={avg !== null ? `Scorecard · ${avg} / 5` : 'Scorecard'} />
            <Card>
              {scores.map((sc, i) => (
                <View key={sc.criterion} style={[ui.row, i > 0 && ui.rowDivider]}>
                  <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>{sc.criterion}</Text>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} hitSlop={4} accessibilityLabel={`${sc.criterion} ${n} of 5`}
                      onPress={() => setScores(scores.map((x, j) => (j === i ? { ...x, score: n } : x)))}>
                      <Feather name="star" size={20} color={n <= sc.score ? '#F59E0B' : '#D6D3CD'} />
                    </Pressable>
                  ))}
                </View>
              ))}
            </Card>
            <Text style={[ui.title, { marginTop: 14, marginBottom: 6 }]}>Notes</Text>
            <TextBox value={notes} onChangeText={setNotes} placeholder="What stood out, any concerns, notice period…" />
            <Text style={[ui.title, { marginTop: 14 }]}>Recommendation</Text>
            <ChipRow options={['', ...RECOMMENDATIONS] as const} value={rec} onChange={setRec} label={(r) => r || 'Not decided'} />
            <Button label="Save scorecard" variant="primary" disabled={!ready} style={{ opacity: ready ? 1 : 0.4 }} onPress={save} />
            {!ready && <Text style={[ui.subtitle, { textAlign: 'center', marginTop: 6 }]}>Score every line and pick a recommendation</Text>}
          </View>
        )}
      </ScrollView>
    </>
  )
}

function Info({ icon, text }: { icon: React.ComponentProps<typeof Feather>['name']; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Feather name={icon} size={15} color={colors.textMuted} />
      <Text style={{ fontSize: 14, color: colors.text, flex: 1 }}>{text}</Text>
    </View>
  )
}
