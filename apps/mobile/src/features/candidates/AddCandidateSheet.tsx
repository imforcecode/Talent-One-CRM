import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useUser } from '../../auth/session'
import { styles as ui } from '../../components/ui'
import { LIMITS, phoneChars } from '@shared/limits'

const EMPTY = { name: '', headline: '', location: '', email: '', phone: '', skills: '' }
const FIELDS: { key: keyof typeof EMPTY; label: string; placeholder: string; keyboard?: 'email-address' | 'phone-pad' }[] = [
  { key: 'name', label: 'Full name', placeholder: 'e.g. Thandeka Zulu' },
  { key: 'headline', label: 'Headline', placeholder: 'e.g. Fitter & Turner' },
  { key: 'email', label: 'Email', placeholder: 'name@example.co.za', keyboard: 'email-address' },
  { key: 'phone', label: 'Phone', placeholder: '+27 …', keyboard: 'phone-pad' },
  { key: 'location', label: 'Location', placeholder: 'e.g. Durban' },
  { key: 'skills', label: 'Skills (comma separated)', placeholder: 'PLC, fault finding, shift work' },
]

export function AddCandidateSheet({ visible, onClose, onAdded }: { visible: boolean; onClose: () => void; onAdded: (id: string) => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const emailOk = /^\S+@\S+\.\S+$/.test(form.email)
  const valid = form.name.trim().length > 1 && !!form.headline.trim() && emailOk

  function close() {
    setForm(EMPTY)
    onClose()
  }

  function save() {
    if (!valid) return
    const id = `c-${Date.now()}`
    dispatch({ type: 'addCandidate', id, by: user.role, candidate: { ...form, skills: form.skills.split(',').map((x) => x.trim()).filter(Boolean) } })
    toast(`${form.name.trim()} added. Consent request sent.`)
    close()
    onAdded(id)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={s.header}>
          <Pressable onPress={close} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Add candidate</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!valid}>
            <Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>Add</Text>
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {FIELDS.map((f) => (
              <View key={f.key}>
                <Text style={s.label}>{f.label}</Text>
                <TextInput maxLength={f.keyboard === 'email-address' ? LIMITS.email : f.keyboard === 'phone-pad' ? LIMITS.phone : LIMITS.short} value={form[f.key]} onChangeText={(v) => setForm({ ...form, [f.key]: f.keyboard === 'phone-pad' ? phoneChars(v) : v })} placeholder={f.placeholder}
                  placeholderTextColor={colors.placeholder} keyboardType={f.keyboard} autoCapitalize={f.keyboard ? 'none' : 'words'}
                  style={s.input} />
              </View>
            ))}
            {!!form.email && !emailOk && <Text style={{ color: '#B91C1C', fontSize: 12 }}>Enter a valid email address.</Text>}
            <Text style={ui.subtitle}>They'll get an email asking for POPIA consent before their details can be shared with clients.</Text>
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
