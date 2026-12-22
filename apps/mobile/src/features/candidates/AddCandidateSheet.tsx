import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useUser } from '../../auth/session'
import { Button, styles as ui } from '../../components/ui'
import { Feather } from '@expo/vector-icons'
import { emailTaken, splitSkills } from '@shared/recruitment'
import type { Candidate } from '@shared/types'
import { pickCv } from './pickCv'
import { LIMITS, isEmail, phoneChars } from '@shared/limits'

const EMPTY = { name: '', headline: '', location: '', email: '', phone: '', skills: '', notice: '', expectedSalary: '' }
const FIELDS: { key: keyof typeof EMPTY; label: string; placeholder: string; keyboard?: 'email-address' | 'phone-pad' }[] = [
  { key: 'name', label: 'Full name', placeholder: 'e.g. Thandeka Zulu' },
  { key: 'headline', label: 'Headline', placeholder: 'e.g. Fitter & Turner' },
  { key: 'email', label: 'Email', placeholder: 'name@example.co.za', keyboard: 'email-address' },
  { key: 'phone', label: 'Phone', placeholder: '+27 …', keyboard: 'phone-pad' },
  { key: 'location', label: 'Location', placeholder: 'e.g. Durban' },
  { key: 'skills', label: 'Skills (comma separated)', placeholder: 'PLC, fault finding, shift work' },
]

const EDIT_FIELDS = [...FIELDS,
  { key: 'notice', label: 'Notice period', placeholder: 'e.g. 30 days' },
  { key: 'expectedSalary', label: 'Expected salary', placeholder: 'e.g. R 30,000 / month' },
] satisfies typeof FIELDS

const formOf = (c: Candidate): typeof EMPTY => ({
  name: c.name, headline: c.headline, location: c.location, email: c.email, phone: c.phone, skills: c.skills.join(', '), notice: c.notice, expectedSalary: c.expectedSalary,
})

/** Adds a candidate, or edits one when `candidate` is given. */
export function AddCandidateSheet({ visible, candidate, onClose, onAdded }: { visible: boolean; candidate?: Candidate; onClose: () => void; onAdded?: (id: string) => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState(candidate ? formOf(candidate) : EMPTY)
  const [cv, setCv] = useState<{ name: string; size: number } | null>(null)
  const [cvError, setCvError] = useState('')
  const emailOk = isEmail(form.email.trim())
  const existing = emailTaken(state, form.email, candidate?.id)
  const valid = form.name.trim().length > 1 && !!form.headline.trim() && emailOk && !existing

  function close() {
    if (!candidate) setForm(EMPTY)
    setCv(null)
    setCvError('')
    onClose()
  }

  function save() {
    if (!valid) return
    if (candidate) {
      dispatch({ type: 'updateCandidate', candidateId: candidate.id, by: user.role, details: { ...form, skills: splitSkills(form.skills) } })
      toast('Details saved')
      close()
      return
    }
    const id = `c-${Date.now()}`
    dispatch({ type: 'addCandidate', id, by: user.role, candidate: { ...form, skills: splitSkills(form.skills) } })
    if (cv) dispatch({ type: 'attachCv', candidateId: id, fileName: cv.name, size: cv.size, by: user.role })
    toast(`${form.name.trim()} added. Consent request sent.`)
    close()
    onAdded?.(id)
  }

  async function chooseCv() {
    const picked = await pickCv()
    if (!picked) return
    if ('problem' in picked) { setCvError(picked.problem); return }
    setCvError('')
    setCv(picked)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close} onShow={() => { if (candidate) setForm(formOf(candidate)) }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={s.header}>
          <Pressable onPress={close} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{candidate ? 'Edit candidate' : 'Add candidate'}</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!valid}>
            <Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>{candidate ? 'Save' : 'Add'}</Text>
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {(candidate ? EDIT_FIELDS : FIELDS).map((f) => (
              <View key={f.key}>
                <Text style={s.label}>{f.label}</Text>
                <TextInput maxLength={f.keyboard === 'email-address' ? LIMITS.email : f.keyboard === 'phone-pad' ? LIMITS.phone : f.key === 'skills' ? 600 : LIMITS.short} value={form[f.key]} onChangeText={(v) => setForm({ ...form, [f.key]: f.keyboard === 'phone-pad' ? phoneChars(v) : v })} placeholder={f.placeholder}
                  placeholderTextColor={colors.placeholder} keyboardType={f.keyboard} autoCapitalize={f.keyboard ? 'none' : 'words'}
                  style={s.input} />
              </View>
            ))}
            {!!form.email && !emailOk && <Text style={{ color: '#B91C1C', fontSize: 12 }}>Enter a valid email address.</Text>}
            {existing && <Text accessibilityRole="alert" style={{ color: '#B91C1C', fontSize: 13 }}>{existing.name} already uses this email address.</Text>}
            {!candidate && (
              <View>
                <Text style={s.label}>CV (PDF or Word, up to 10 MB)</Text>
                <Button label={cv ? cv.name : 'Upload CV'} icon={<Feather name="upload" size={15} color={colors.ink} />} onPress={chooseCv} />
                {!!cvError && <Text accessibilityRole="alert" style={{ color: '#B91C1C', fontSize: 12, marginTop: 6 }}>{cvError}</Text>}
              </View>
            )}
            {!candidate && <Text style={ui.subtitle}>They'll get an email asking for POPIA consent before their details can be shared with clients.</Text>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 12, fontSize: 15, color: colors.ink },
})
