import { useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { STAGES, applicationsForJob } from '@shared/recruitment'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { JOB_TONE } from './jobTone'
import { Button } from '../../components/ui'
import { fields } from '../../components/kit'
import { can } from '@shared/permissions'
import { deleteImpact, jobToInput, postedDate, shareSummary } from '@shared/jobs'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useUser } from '../../auth/session'
import { JobFormSheet } from './JobFormSheet'
import { ShareJobSheet } from './ShareJobSheet'

export function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const job = state.jobs.find((j) => j.id === id)
  const user = useUser()
  const canManage = can(user.role, 'jobs.manage')
  const [sheet, setSheet] = useState<'edit' | 'share' | 'delete' | null>(null)
  const apps = useMemo(() => (job ? applicationsForJob(state, job.id) : []), [state, job])
  const suggestions = useMemo(() => (!job ? [] : state.candidates
    .filter((c) => !apps.some((a) => a.candidate.id === c.id) && (c.fit[job.id] ?? 0) >= 75 && c.status !== 'Placed')
    .sort((a, b) => (b.fit[job.id] ?? 0) - (a.fit[job.id] ?? 0))), [state.candidates, apps, job])

  if (!job) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Job not found.</Text></View>

  return (
    <>
      <Stack.Screen options={{ title: job.code }} />
      <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{job.title}</Text>
            <Text style={ui.subtitle}>{job.client} · {job.location}</Text>
          </View>
          <Pill label={job.status} tone={JOB_TONE[job.status]} />
        </View>

        <Card style={{ padding: 16, marginTop: 16, gap: 8 }}>
          <Text style={s.body}>{job.summary}</Text>
          <Text style={ui.subtitle}>{job.salary}</Text>
          <Text style={ui.subtitle}>{job.openings} opening{job.openings === 1 ? '' : 's'} · posted {job.posted}</Text>
          {!!job.closes && <Text style={ui.subtitle}>Applications close {postedDate(job.closes)}</Text>}
          {job.confidential && <Text style={ui.subtitle}>Client's name hidden in shared posts</Text>}
        </Card>

        {canManage && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button label="Share" variant="primary" style={{ flex: 1.3 }} icon={<Feather name="share-2" size={15} color="#fff" />} onPress={() => setSheet('share')} />
              <Button label="Edit" style={{ flex: 1 }} icon={<Feather name="edit-2" size={15} color={colors.ink} />} onPress={() => setSheet('edit')} />
              <Button label="" accessibilityLabel="Delete job" style={{ width: 46 }} icon={<Feather name="trash-2" size={16} color="#B91C1C" />} onPress={() => setSheet('delete')} />
            </View>
            <Text style={[ui.subtitle, { marginTop: 8 }]}>{shareSummary(job)}</Text>
          </>
        )}

        <View style={s.section}>
          <SectionHeader title={`Candidates (${apps.length})`} action="Board" onAction={() => router.push('/matches')} />
          <Card>
            {apps.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No candidates yet.</Text>}
            {STAGES.flatMap((st) => apps.filter((a) => a.application.stage === st.id).map(({ application: a, candidate: c }) => (
              <Pressable key={a.id} onPress={() => router.push(`/candidate/${c.id}`)} style={[ui.row, ui.rowDivider]}>
                <Avatar initials={c.initials} color={c.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{c.name}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{st.label} · {a.next}</Text>
                </View>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: st.color }} />
              </Pressable>
            )))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Suggested matches" />
          <Card>
            {suggestions.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No new strong matches.</Text>}
            {suggestions.map((c, i) => (
              <View key={c.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Avatar initials={c.initials} color={c.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{c.name} · {c.fit[job.id]}%</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{c.why[job.id]}</Text>
                </View>
                <Pressable style={s.add} accessibilityLabel={`Add ${c.name}`}
                  onPress={() => { dispatch({ type: 'addToJob', candidateId: c.id, jobId: job.id }); toast(`${c.name} added to ${job.code}`) }}>
                  <Feather name="plus" size={16} color={colors.ink} />
                </Pressable>
              </View>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Requirements" />
          <Card style={{ padding: 16, gap: 10 }}>
            {job.requirements.map((r) => (
              <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[s.body, { flex: 1 }]}>{r.label}</Text>
                <Pill label={r.kind} tone={r.kind === 'Required' ? 'lavender' : 'neutral'} />
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
      {canManage && <JobFormSheet job={job} visible={sheet === 'edit'} onClose={() => setSheet(null)} />}
      {canManage && <ShareJobSheet job={job} visible={sheet === 'share'} onClose={() => setSheet(null)} />}
      {canManage && (
        <Modal visible={sheet === 'delete'} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setSheet(null)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
            <View style={fields.sheetHeader}>
              <Pressable onPress={() => setSheet(null)} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
              <Text style={ui.title}>Delete {job.code}?</Text>
              <View style={{ width: 44 }} />
            </View>
            <View style={{ padding: 16, gap: 12 }}>
              <Text style={s.body}>This removes {job.title} for {job.client} and can't be undone.</Text>
              {(() => {
                const impact = deleteImpact(state, job.id)
                return impact.candidates > 0 || impact.interviews > 0
                  ? <Text style={[s.body, { color: '#B45309' }]}>{impact.candidates} candidate{impact.candidates === 1 ? '' : 's'} come off this job{impact.interviews ? ` and ${impact.interviews} interview${impact.interviews === 1 ? ' is' : 's are'} cancelled` : ''}. They stay in your talent pool.</Text>
                  : null
              })()}
              <Button label="Delete job" variant="primary" style={{ backgroundColor: '#B91C1C' }}
                onPress={() => { dispatch({ type: 'deleteJob', jobId: job.id, by: user.role }); setSheet(null); toast(`${job.title} deleted`); router.back() }} />
              {job.status !== 'Filled' && (
                <Button label="Put on hold instead"
                  onPress={() => { dispatch({ type: 'saveJob', id: job.id, job: { ...jobToInput(job), status: 'On hold' }, by: user.role, byName: user.name, at: '' }); setSheet(null); toast('Job put on hold') }} />
              )}
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </>
  )
}

const s = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', color: colors.ink },
  body: { fontSize: 13.5, color: colors.text, lineHeight: 20 },
  section: { marginTop: 22 },
  add: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
})
