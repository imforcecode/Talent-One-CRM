import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { Button } from '../../components/ui'
import { Feather } from '@expo/vector-icons'
import { JobFormSheet } from './JobFormSheet'
import { STAGES, stageCounts } from '@shared/recruitment'
import { searchItems } from '@shared/text-match'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow, SearchField } from '../../components/kit'
import { JOB_TONE } from './jobTone'

const FILTERS = ['All', 'Open', 'On hold', 'Filled'] as const

export function JobsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<(typeof FILTERS)[number]>('All')
  const canManage = can(useUser().role, 'jobs.manage')
  const params = useLocalSearchParams<{ new?: string }>()
  const [adding, setAdding] = useState(params.new === '1')
  const jobs = useMemo(() => searchItems(state.jobs.filter((j) => status === 'All' || j.status === status), query,
    (j) => [j.code, j.title, j.client, j.location]), [state.jobs, query, status])

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
      {canManage && <Button label="New job post" variant="primary" style={{ marginTop: 12 }} icon={<Feather name="plus" size={15} color="#fff" />} onPress={() => setAdding(true)} />}
      <SearchField value={query} onChangeText={setQuery} placeholder="Search job, client or place" />
      <ChipRow options={FILTERS} value={status} onChange={setStatus} />
      <View style={{ gap: 10 }}>
        {jobs.map((j) => {
          const counts = stageCounts(state, j.id)
          const total = Object.values(counts).reduce((a, b) => a + b, 0)
          return (
            <Pressable key={j.id} onPress={() => router.push(`/job/${j.id}`)} style={s.card}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.subtitle}>{j.code}</Text>
                  <Text style={s.title}>{j.title}</Text>
                  <Text style={ui.subtitle}>{j.client} · {j.location}</Text>
                </View>
                <Pill label={j.status} tone={JOB_TONE[j.status]} />
              </View>
              <View style={s.bar}>
                {total > 0 && STAGES.map((st) => counts[st.id] > 0 && (
                  <View key={st.id} style={{ flex: counts[st.id], backgroundColor: st.color }} />
                ))}
              </View>
              <Text style={[ui.subtitle, { marginTop: 8 }]}>{total} candidates · {j.openings} opening{j.openings === 1 ? '' : 's'} · posted {j.posted}{j.shares?.length ? ` · shared ${j.shares.length}×` : ''}</Text>
            </Pressable>
          )
        })}
      </View>
      {canManage && <JobFormSheet visible={adding} onClose={() => setAdding(false)} onSaved={(id) => router.push(`/job/${id}`)} />}
    </ScrollView>
  )
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink, marginVertical: 2 },
  bar: { flexDirection: 'row', height: 7, borderRadius: 4, overflow: 'hidden', backgroundColor: '#F1EFEB', marginTop: 14 },
})
