import { useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { STAGES, boardColumns, hasConsent, moveBlock, stageLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { Application, StageId } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, styles as ui } from '../../components/ui'
import { ChipRow, ScreenTitle } from '../../components/kit'

export function MatchesScreen() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const [jobId, setJobId] = useState('all')
  const [stage, setStage] = useState<StageId>('screened')
  const [moving, setMoving] = useState<Application | null>(null)

  const columns = useMemo(() => boardColumns(state, jobId === 'all' ? undefined : jobId), [state, jobId])
  const current = columns.find((c) => c.stage.id === stage)!

  function move(a: Application, to: StageId) {
    setMoving(null)
    if (a.stage === to) return
    const block = moveBlock(state, a.id, to)
    if (block) { toast(block, 'warn'); return }
    dispatch({ type: 'moveApplication', applicationId: a.id, stage: to })
    toast(`${state.candidates.find((c) => c.id === a.candidateId)?.name} moved to ${stageLabel(to)}`)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <ScreenTitle title="Matches" subtitle="Tap Move to change a candidate's stage" />
        <ChipRow options={['all', ...state.jobs.map((j) => j.id)]} value={jobId} onChange={setJobId}
          label={(id) => (id === 'all' ? 'All jobs' : state.jobs.find((j) => j.id === id)!.title)} />

        {/* Stage tabs with counts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {columns.map(({ stage: st, items }) => {
            const on = st.id === stage
            return (
              <Pressable key={st.id} onPress={() => setStage(st.id)} accessibilityState={{ selected: on }}
                style={[s.stageTab, on && { borderColor: st.color, backgroundColor: colors.surface }]}>
                <View style={[s.dot, { backgroundColor: st.color }]} />
                <Text style={[s.stageText, on && { color: colors.ink }]}>{st.label}</Text>
                <Text style={s.count}>{items.length}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        <View style={{ marginTop: 14, gap: 10 }}>
          {current.items.length === 0 && (
            <View style={s.empty}><Text style={ui.subtitle}>No one in {current.stage.label} yet.</Text></View>
          )}
          {current.items.map(({ application: a, candidate: c, job }) => (
            <View key={a.id} style={s.card}>
              <Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} onPress={() => router.push(`/candidate/${c.id}`)}>
                <Avatar initials={c.initials} color={c.color} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{c.name}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{job.title} · {job.client}</Text>
                </View>
                <Pressable hitSlop={10} accessibilityLabel={a.favourite ? 'Remove favourite' : 'Mark favourite'}
                  onPress={() => dispatch({ type: 'toggleFavourite', applicationId: a.id })}>
                  <Feather name="heart" size={18} color={a.favourite ? '#E11D48' : '#C9C6BF'} />
                </Pressable>
              </Pressable>
              {!hasConsent(c) && <Text style={{ fontSize: 12, fontWeight: '600', color: '#92400E', marginTop: 8 }}>POPIA consent pending</Text>}
              <View style={s.cardFooter}>
                {c.fit[job.id] !== undefined && <Text style={s.fit}>{c.fit[job.id]}% fit</Text>}
                <Text style={[ui.subtitle, { flex: 1 }]} numberOfLines={1}>{a.next}</Text>
                <Pressable style={s.moveButton} onPress={() => setMoving(a)}>
                  <Feather name="shuffle" size={13} color={colors.ink} />
                  <Text style={s.moveText}>Move</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={!!moving} transparent animationType="fade" onRequestClose={() => setMoving(null)}>
        <Pressable style={s.backdrop} onPress={() => setMoving(null)}>
          <View style={s.sheet}>
            <Text style={[ui.title, { marginBottom: 8 }]}>Move to stage</Text>
            {STAGES.map((st) => (
              <Pressable key={st.id} onPress={() => moving && move(moving, st.id)} style={s.option}>
                <View style={[s.dot, { backgroundColor: st.color }]} />
                <Text style={[s.optionText, moving?.stage === st.id && { fontWeight: '700' }]}>{st.label}</Text>
                {moving?.stage === st.id && <Feather name="check" size={16} color={colors.ink} />}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  stageTab: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: '#F1EFEB' },
  stageText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  count: { fontSize: 12, color: colors.textFaint },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#DAD7D0', borderRadius: 16, padding: 24, alignItems: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 14 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  fit: { fontSize: 12, fontWeight: '700', color: '#4338CA', backgroundColor: '#EEF4FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  moveButton: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong },
  moveText: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,19,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, borderTopWidth: 1, borderTopColor: '#F3F1ED' },
  optionText: { flex: 1, fontSize: 15, color: colors.ink },
})
