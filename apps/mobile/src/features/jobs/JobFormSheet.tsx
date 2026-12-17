import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { JOB_STATUSES, emptyJob, jobProblem, jobToInput, parseRequirements, requirementsText, type JobInput } from '@shared/jobs'
import { colors } from '@shared/theme'
import type { Job } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { styles as ui } from '../../components/ui'
import { ChipRow, TextBox, fields } from '../../components/kit'
import { newId, nowStamp } from '../sales/ids'
import { LIMITS, digitsOnly } from '@shared/limits'

/** Create a job post, or edit one when `job` is given. */
export function JobFormSheet({ job, visible, onClose, onSaved }: { job?: Job; visible: boolean; onClose: () => void; onSaved?: (id: string) => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [f, setF] = useState<JobInput>(job ? jobToInput(job) : emptyJob())
  const [reqs, setReqs] = useState(requirementsText(f.requirements))
  const [openings, setOpenings] = useState(String(f.openings))
  const [tried, setTried] = useState(false)
  const input: JobInput = { ...f, openings: Number(openings), requirements: parseRequirements(reqs) }
  const problem = jobProblem(input)
  const set = <K extends keyof JobInput>(k: K, v: JobInput[K]) => setF({ ...f, [k]: v })

  function reset() {
    const start = job ? jobToInput(job) : emptyJob()
    setF(start); setReqs(requirementsText(start.requirements)); setOpenings(String(start.openings)); setTried(false)
  }

  function save() {
    setTried(true)
    if (problem) return
    const id = job?.id ?? newId('job')
    dispatch({ type: 'saveJob', id, job: input, by: user.role, byName: user.name, at: nowStamp() })
    toast(job ? 'Job post updated' : `${input.title.trim()} posted`)
    onClose()
    onSaved?.(id)
  }

  const text = (k: 'title' | 'client' | 'location' | 'salary', label: string, placeholder: string) => (
    <View>
      <Text style={fields.label}>{label}</Text>
      <TextInput maxLength={LIMITS.short} value={f[k]} onChangeText={(v) => set(k, v)} placeholder={placeholder} placeholderTextColor={colors.placeholder} style={fields.input} />
    </View>
  )

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={reset}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{job ? `Edit ${job.code}` : 'New job post'}</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={ui.link}>{job ? 'Save' : 'Post'}</Text></Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {text('title', 'Job title', 'e.g. Millwright')}
            {text('client', 'Client', "Who it's for")}
            {text('location', 'Location', 'e.g. Pietermaritzburg')}
            {text('salary', 'Salary', 'e.g. R32k–R38k pm')}
            <View>
              <Text style={fields.label}>Openings</Text>
              <TextInput maxLength={3} value={openings} onChangeText={(v) => setOpenings(digitsOnly(v, 3))} keyboardType="number-pad" style={fields.input} />
            </View>
            <View>
              <Text style={fields.label}>Status</Text>
              <ChipRow options={JOB_STATUSES} value={f.status} onChange={(v) => set('status', v)} />
            </View>
            <View>
              <Text style={fields.label}>About the role</Text>
              <TextBox value={f.summary} onChangeText={(v) => set('summary', v)} placeholder="What the person will do, shifts, start date…" style={{ minHeight: 90 }} />
            </View>
            <View>
              <Text style={fields.label}>Requirements, one per line</Text>
              <TextBox value={reqs} onChangeText={setReqs} placeholder={'Red Seal millwright\n5 years in manufacturing\nNice to have: PLC basics'} style={{ minHeight: 100 }} />
              <Text style={[ui.subtitle, { marginTop: 6 }]}>Start a line with “Nice to have:” for a preferred skill.</Text>
            </View>
            <View>
              <Text style={fields.label}>Applications close (YYYY-MM-DD, optional)</Text>
              <TextInput maxLength={10} value={f.closes} onChangeText={(v) => set('closes', v.replace(/[^\d-]/g, ''))} placeholder="2027-01-15" placeholderTextColor={colors.placeholder} keyboardType="numbers-and-punctuation" style={fields.input} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>Hide the client's name when shared</Text>
              <Switch value={f.confidential} onValueChange={(v) => set('confidential', v)} />
            </View>
            {tried && problem && <Text style={{ color: '#B91C1C', fontSize: 12.5 }}>{problem}</Text>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
