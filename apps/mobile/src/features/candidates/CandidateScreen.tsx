import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import {
  CANDIDATE_STATUSES, NO_CV, STATUS_TONE, applicationsForCandidate, hasConsent, requirementChecks, stageColor, stageLabel,
} from '@shared/recruitment'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { useCall } from '../../calls/CallProvider'
import { ChipRow } from '../../components/kit'
import { ConfirmSheet } from '../../components/ConfirmSheet'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { AddCandidateSheet } from './AddCandidateSheet'
import { pickCv } from './pickCv'

export function CandidateScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const { dial } = useCall()
  const candidate = state.candidates.find((c) => c.id === id)
  const apps = candidate ? applicationsForCandidate(state, candidate.id) : []
  const [fitJobId, setFitJobId] = useState<string | undefined>(apps[0]?.job.id)
  const [picking, setPicking] = useState(false)
  const [editing, setEditing] = useState(false)
  const [consenting, setConsenting] = useState(false)
  const role = useUser().role
  const canEdit = can(role, 'candidates.add')

  if (!candidate) {
    return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Candidate not found.</Text></View>
  }

  const fitJob = state.jobs.find((j) => j.id === (fitJobId ?? apps[0]?.job.id)) ?? state.jobs[0]!
  const checks = requirementChecks(candidate, fitJob)
  const otherJobs = state.jobs.filter((j) => j.status === 'Open' && !apps.some((a) => a.job.id === j.id))
  const noConsent = !hasConsent(candidate)

  async function addCv() {
    if (!candidate) return
    const picked = await pickCv()
    if (!picked) return
    if ('problem' in picked) { toast(picked.problem, 'warn'); return }
    dispatch({ type: 'attachCv', candidateId: candidate.id, fileName: picked.name, size: picked.size, by: role })
    toast('CV added')
  }

  return (
    <>
      <Stack.Screen options={{ title: candidate.name }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ alignItems: 'center' }}>
          <Avatar initials={candidate.initials} color={candidate.color} size={64} />
          <Text style={s.name}>{candidate.name}</Text>
          <Text style={ui.subtitle}>{candidate.headline}{candidate.location ? ` · ${candidate.location}` : ''}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Pill label={candidate.status} tone={STATUS_TONE[candidate.status]} />
            <Pill label={noConsent ? candidate.consentUntil : `POPIA consent to ${candidate.consentUntil}`} tone={noConsent ? 'amber' : 'green'} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <Button label="Email" icon={<Feather name="mail" size={15} color={colors.ink} />} style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/compose', params: { to: candidate.email } })} />
          {!!candidate.phone && (
            <Button label="Call" icon={<Feather name="phone" size={15} color={colors.ink} />} style={{ flex: 1 }}
              onPress={() => dial(candidate.phone, candidate.name)} />
          )}
          <Button label="Add to job" variant="primary" style={{ flex: 1.3 }} disabled={otherJobs.length === 0} onPress={() => setPicking(true)} />
        </View>

        {noConsent && (
          <View style={{ marginTop: 14, padding: 14, borderRadius: 14, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', gap: 10 }}>
            <Text style={{ fontSize: 13, lineHeight: 18, color: '#92400E' }}>Waiting for POPIA consent. They can be screened and interviewed, but not sent to a client.</Text>
            {canEdit && <Button label="Record consent" onPress={() => setConsenting(true)} />}
          </View>
        )}

        <View style={s.section}>
          <SectionHeader title="Fit for a job" />
          <ChipRow options={state.jobs.map((j) => j.id)} value={fitJob.id} onChange={setFitJobId}
            label={(jid) => state.jobs.find((j) => j.id === jid)!.title} />
          <Card style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[ui.title, { flex: 1 }]}>{fitJob.code} · {fitJob.client}</Text>
              <Text style={s.bigFit}>{candidate.fit[fitJob.id] !== undefined ? `${candidate.fit[fitJob.id]}%` : '—'}</Text>
            </View>
            {checks.map(({ requirement: r, met }) => (
              <View key={r.label} style={s.check}>
                <View style={[s.checkIcon, { backgroundColor: met ? '#DCFCE7' : '#FEF3C7' }]}>
                  <Feather name={met ? 'check' : 'x'} size={12} color={met ? '#15803D' : '#B45309'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.checkText}>{r.label} <Text style={{ color: colors.placeholder, fontSize: 12 }}>· {r.kind}</Text></Text>
                  <Text style={ui.subtitle}>{met ? 'Found in CV' : 'Not found in CV, ask in screening'}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title={`Applications (${apps.length})`} />
          <Card>
            {apps.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Not put forward for any job yet.</Text>}
            {apps.map(({ application: a, job }, i) => (
              <Pressable key={a.id} onPress={() => router.push(`/job/${job.id}`)} style={[ui.row, i > 0 && ui.rowDivider]}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: stageColor(a.stage) }} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{job.title} · {job.client}</Text>
                  <Text style={ui.subtitle}>{stageLabel(a.stage)} · {a.next}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.placeholder} />
              </Pressable>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Status" />
          <ChipRow options={CANDIDATE_STATUSES} value={candidate.status}
            onChange={(st) => { dispatch({ type: 'setCandidateStatus', candidateId: candidate.id, status: st }); toast('Status updated') }} />
        </View>

        <View style={s.section}>
          <SectionHeader title="Details" action={canEdit ? 'Edit' : undefined} onAction={() => setEditing(true)} />
          <Card style={{ padding: 16, gap: 10 }}>
            {[
              ['phone', candidate.phone || 'No phone'],
              ['mail', candidate.email],
              ['file-text', candidate.cvFile],
              ['clock', `Notice: ${candidate.notice}`],
              ['credit-card', `Expected: ${candidate.expectedSalary}`],
            ].map(([icon, text]) => (
              <View key={icon} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Feather name={icon as 'phone'} size={15} color={colors.placeholder} />
                <Text style={s.detail}>{text}</Text>
              </View>
            ))}
            {canEdit && <Button label={candidate.cvFile === NO_CV ? 'Upload CV' : 'Replace CV'} icon={<Feather name="upload" size={15} color={colors.ink} />} onPress={addCv} />}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {candidate.skills.map((sk) => <Pill key={sk} label={sk} />)}
            </View>
          </Card>
        </View>

        {candidate.history.length > 0 && (
          <View style={s.section}>
            <SectionHeader title="Work history" />
            <Card style={{ padding: 16, gap: 14 }}>
              {candidate.history.map((h) => (
                <View key={h.role + h.period}>
                  <Text style={ui.title}>{h.role}</Text>
                  <Text style={ui.subtitle}>{h.employer} · {h.period}</Text>
                  <Text style={[s.detail, { marginTop: 4 }]}>{h.summary}</Text>
                </View>
              ))}
            </Card>
          </View>
        )}

        <View style={s.section}>
          <SectionHeader title="Activity" />
          <Card>
            {candidate.activity.map((a, i) => (
              <View key={a.id} style={[ui.row, i > 0 && ui.rowDivider, { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>
                <Text style={s.detail}>{a.text}</Text>
                <Text style={ui.subtitle}>{a.when}</Text>
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>

      {canEdit && <AddCandidateSheet candidate={candidate} visible={editing} onClose={() => setEditing(false)} />}
      <ConfirmSheet visible={consenting} onClose={() => setConsenting(false)} title={`Record consent for ${candidate.name}`} action="They agreed"
        message="Only do this if they have agreed in writing that Talent One may share their details with clients. It is kept for 12 months and shown in their activity."
        onConfirm={() => { dispatch({ type: 'recordConsent', candidateId: candidate.id, by: role }); setConsenting(false); toast('Consent recorded. They can now go to clients.') }} />
      <Modal visible={picking} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPicking(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
          <View style={s.sheetHeader}>
            <Text style={ui.title}>Add to a job</Text>
            <Pressable onPress={() => setPicking(false)} hitSlop={10}><Text style={ui.link}>Close</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
            {otherJobs.map((j) => (
              <Pressable key={j.id} style={s.jobOption}
                onPress={() => {
                  dispatch({ type: 'addToJob', candidateId: candidate.id, jobId: j.id })
                  toast(`${candidate.name} added to ${j.code}`)
                  setFitJobId(j.id)
                  setPicking(false)
                }}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{j.code} · {j.title}</Text>
                  <Text style={ui.subtitle}>{j.client} · {j.location}</Text>
                </View>
                {candidate.fit[j.id] !== undefined && <Pill label={`${candidate.fit[j.id]}% fit`} tone="blue" />}
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  )
}

const s = StyleSheet.create({
  name: { fontSize: 22, fontWeight: '700', color: colors.ink, marginTop: 10 },
  section: { marginTop: 22 },
  bigFit: { fontSize: 22, fontWeight: '700', color: colors.ink },
  check: { flexDirection: 'row', gap: 10, marginTop: 12 },
  checkIcon: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkText: { fontSize: 13.5, fontWeight: '500', color: colors.ink },
  detail: { fontSize: 13.5, color: colors.text },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  jobOption: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: tones.neutral.border, borderRadius: 14, padding: 14 },
})
