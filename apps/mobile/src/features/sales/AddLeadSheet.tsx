import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { TODAY } from '@shared/comms-data'
import { LEAD_SOURCES, type NewLead } from '@shared/sales'
import { colors } from '@shared/theme'
import type { LeadSource } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useUser } from '../../auth/session'
import { styles as ui } from '../../components/ui'
import { ChipRow, fields } from '../../components/kit'
import { newId, nowStamp } from './ids'
import { LIMITS, digitsOnly, phoneChars } from '@shared/limits'

const EMPTY = { company: '', sector: '', city: '', name: '', title: '', email: '', phone: '', value: '', roles: '', nextStep: 'First call' }
type Key = keyof typeof EMPTY
const FIELDS: { key: Key; label: string; placeholder: string; keyboard?: 'email-address' | 'phone-pad' | 'number-pad' }[] = [
  { key: 'company', label: 'Company', placeholder: 'e.g. Umgeni Steel Fabricators' },
  { key: 'sector', label: 'Sector', placeholder: 'e.g. Manufacturing' },
  { key: 'city', label: 'City', placeholder: 'e.g. Pinetown' },
  { key: 'name', label: 'Contact name', placeholder: 'Who you will speak to' },
  { key: 'title', label: 'Contact title', placeholder: 'e.g. HR Manager' },
  { key: 'email', label: 'Contact email', placeholder: 'name@company.co.za', keyboard: 'email-address' },
  { key: 'phone', label: 'Contact phone', placeholder: '+27 …', keyboard: 'phone-pad' },
  { key: 'roles', label: 'Roles they need', placeholder: 'e.g. 6 artisans, 2 supervisors' },
  { key: 'value', label: 'Expected fee (R)', placeholder: 'e.g. 250000', keyboard: 'number-pad' },
  { key: 'nextStep', label: 'Next step (due today)', placeholder: 'e.g. First call' },
]

export function AddLeadSheet({ visible, onClose, onAdded }: { visible: boolean; onClose: () => void; onAdded: (id: string) => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [source, setSource] = useState<LeadSource>(user.role === 'sales' ? 'Market search' : user.role === 'hr' ? 'HR handoff' : 'Manager')
  const emailOk = !form.email || /^\S+@\S+\.\S+$/.test(form.email)
  const valid = form.company.trim().length > 1 && form.name.trim().length > 1 && emailOk && (!!form.email || !!form.phone)

  function close() {
    setForm(EMPTY)
    onClose()
  }

  function save() {
    if (!valid) return
    const id = newId('ld')
    const lead: NewLead = {
      company: form.company, sector: form.sector, city: form.city,
      contact: { name: form.name, title: form.title, email: form.email, phone: form.phone },
      value: Number(form.value.replace(/\D/g, '')) || 0, roles: form.roles, source,
      ownerId: user.role === 'sales' ? state.userId : 'u-kabelo',
      nextStep: form.nextStep.trim(), nextDue: form.nextStep.trim() ? TODAY : '',
    }
    dispatch({ type: 'addLead', lead, id, at: nowStamp(), by: user.role, byName: user.name })
    toast(user.role === 'sales' ? `${form.company.trim()} added to your leads` : `${form.company.trim()} handed to Sales`)
    close()
    if (user.role === 'sales') onAdded(id)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={close} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{user.role === 'sales' ? 'New lead' : 'Hand a lead to Sales'}</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!valid}>
            <Text style={[ui.link, { color: valid ? colors.link : colors.placeholder }]}>Add</Text>
          </Pressable>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {FIELDS.map((f) => (
              <View key={f.key}>
                <Text style={fields.label}>{f.label}</Text>
                <TextInput maxLength={f.keyboard === 'email-address' ? LIMITS.email : f.keyboard === 'phone-pad' ? LIMITS.phone : f.keyboard === 'number-pad' ? LIMITS.money : LIMITS.short} value={form[f.key]} onChangeText={(v) => setForm({ ...form, [f.key]: f.keyboard === 'number-pad' ? digitsOnly(v) : f.keyboard === 'phone-pad' ? phoneChars(v) : v })} placeholder={f.placeholder}
                  placeholderTextColor={colors.placeholder} keyboardType={f.keyboard} autoCapitalize={f.keyboard ? 'none' : 'words'}
                  style={fields.input} />
              </View>
            ))}
            {!emailOk && <Text style={{ color: '#B91C1C', fontSize: 12 }}>Enter a valid email address.</Text>}
            <View>
              <Text style={fields.label}>Source</Text>
              <ChipRow options={LEAD_SOURCES.filter((s) => s !== 'Import')} value={source} onChange={setSource} />
            </View>
            <Text style={ui.subtitle}>We need an email or a phone number to reach the contact. Business contact details only: POPIA still applies.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  )
}
