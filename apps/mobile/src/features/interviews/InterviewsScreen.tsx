import { useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { averageScore, interviewParts, relativeDay, splitInterviews } from '@shared/recruitment'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Avatar, Button, Pill, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'
import { ScheduleSheet } from './ScheduleSheet'

const TABS = ['Upcoming', 'To score', 'Past'] as const
export const MODE_ICON = { Teams: 'video', 'On site': 'map-pin', Phone: 'phone' } as const

export function InterviewsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const params = useLocalSearchParams<{ schedule?: string }>()
  const [tab, setTab] = useState<(typeof TABS)[number]>('Upcoming')
  const [scheduling, setScheduling] = useState(params.schedule === '1')
  const groups = splitInterviews(state, TODAY)
  const list = tab === 'Upcoming' ? groups.upcoming : tab === 'To score' ? groups.toScore : groups.past

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <Button label="Schedule interview" variant="primary" icon={<Feather name="calendar" size={15} color="#fff" />} onPress={() => setScheduling(true)} />
            <ChipRow options={TABS} value={tab} onChange={setTab}
              label={(t) => `${t} ${t === 'Upcoming' ? groups.upcoming.length : t === 'To score' ? groups.toScore.length : groups.past.length}`} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>No interviews here.</Text>}
        renderItem={({ item: iv, index }) => {
          const { candidate, job } = interviewParts(state, iv)
          const avg = averageScore(iv.scorecard)
          return (
            <Pressable onPress={() => router.push(`/interview/${iv.id}`)}
              style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
              <Avatar initials={candidate.initials} color={candidate.color} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>{candidate.name}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{job.title} · {job.client}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                  <Feather name={MODE_ICON[iv.mode]} size={11} color={colors.textMuted} />
                  <Text style={[ui.subtitle, { color: colors.textMuted, marginTop: 0 }]}>{relativeDay(iv.date, TODAY)} · {iv.start}</Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                {iv.status === 'Cancelled' && <Pill label="Cancelled" />}
                {iv.recommendation && <Pill label={iv.recommendation} tone={iv.recommendation === 'Advance' ? 'green' : iv.recommendation === 'Hold' ? 'amber' : 'neutral'} />}
                {avg !== null && <Text style={ui.subtitle}>{avg} / 5</Text>}
              </View>
            </Pressable>
          )
        }}
      />
      <ScheduleSheet visible={scheduling} onClose={() => setScheduling(false)} onBooked={(id) => router.push(`/interview/${id}`)} />
    </View>
  )
}
