import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { COMPANY_DOMAINS, type DirectoryUser } from '@shared/auth'
import { LIMITS, cleanText } from '@shared/limits'
import { inviteError, userChangeError } from '@shared/security'
import type { Role } from '@shared/types'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Pill, styles as ui } from '../../components/ui'
import { ChipRow, SearchField, fields } from '../../components/kit'
import { ROLE_LABELS } from '../account/AccountScreen'
import { newId } from '../sales/ids'
import { Hint, useActor } from './bits'

const ROLES: Role[] = ['recruitment', 'sales', 'hr', 'management', 'it_admin']
const COLOURS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE185D']

export function UsersScreen() {
  const { state, dispatch } = useRecruitment()
  const me = useUser()
  const actor = useActor()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)
  const rows = state.users.filter((u) => !q.trim() || `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()))
  const change = (u: DirectoryUser, c: { role?: Role; active?: boolean }) => {
    const err = userChangeError(u, me.email, c)
    if (err) { toast(err); return }
    dispatch({ type: 'updateUser', id: u.id, ...c, ...actor() })
    toast(c.active === false ? `${u.name} can no longer sign in` : c.active ? `${u.name} can sign in again` : `${u.name} is now in ${ROLE_LABELS[c.role!]}`)
    setConfirm(null)
  }
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Hint>Only {COMPANY_DOMAINS.join(', ')} Microsoft 365 accounts you add can sign in. There is no sign-up.</Hint>
      <Button label="Add person" variant="primary" onPress={() => setInviting(true)} />
      <SearchField value={q} onChangeText={setQ} maxLength={LIMITS.search} placeholder="Search people" accessibilityLabel="Search people" />
      <Card>
        {rows.map((u, i) => {
          const self = u.email.toLowerCase() === me.email.toLowerCase()
          return (
            <View key={u.id} style={i > 0 && ui.rowDivider}>
              <Pressable onPress={() => setOpen(open === u.id ? null : u.id)} style={ui.row} accessibilityRole="button">
                <Avatar initials={u.initials} color={u.active ? u.color : '#716E67'} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{u.name}{self ? ' · you' : ''}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{u.email}</Text>
                </View>
                <Pill label={u.active ? ROLE_LABELS[u.role] : 'Switched off'} tone={u.active ? 'neutral' : 'red'} />
              </Pressable>
              {open === u.id && (
                <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 8 }}>
                  {self ? <Hint>You can’t change or switch off your own account.</Hint> : u.active && (
                    <View><Text style={fields.label}>Department</Text><ChipRow options={ROLES} value={u.role} onChange={(role) => change(u, { role })} label={(r) => ROLE_LABELS[r]} /></View>
                  )}
                  {u.active && <Button label="Reset two-factor sign-in" onPress={() => { dispatch({ type: 'resetMfa', id: u.id, ...actor() }); toast(`${u.name} sets up two-factor at next sign-in`) }} />}
                  {!self && (u.active
                    ? confirm === u.id
                      ? <View style={{ gap: 6 }}><Text style={{ color: '#B91C1C', fontSize: 13 }}>{u.name} will be signed out everywhere. Their records stay.</Text><Button label="Yes, switch off" onPress={() => change(u, { active: false })} /></View>
                      : <Button label="Switch off" onPress={() => setConfirm(u.id)} />
                    : <Button label="Switch on" variant="primary" onPress={() => change(u, { active: true })} />)}
                </View>
              )}
            </View>
          )
        })}
      </Card>
      {inviting && <InviteSheet onClose={() => setInviting(false)} />}
    </ScrollView>
  )
}

function InviteSheet({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [f, setF] = useState({ name: '', email: '', title: '', role: 'recruitment' as Role })
  const err = inviteError(f, state.users)
  function save() {
    if (err) return
    const name = f.name.trim()
    const user: DirectoryUser = { id: newId('u'), name, email: f.email.trim().toLowerCase(), title: f.title.trim() || ROLE_LABELS[f.role], role: f.role, initials: name.split(/\s+/).slice(0, 2).map((p) => p[0]!.toUpperCase()).join(''), color: COLOURS[state.users.length % COLOURS.length]!, active: true }
    dispatch({ type: 'inviteUser', user, ...actor() })
    toast(`${name} added`)
    onClose()
  }
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Add a person</Text>
          <Pressable onPress={save} hitSlop={10} disabled={!!err}><Text style={[ui.link, { color: err ? colors.placeholder : colors.link }]}>Add</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View><Text style={fields.label}>Full name</Text><TextInput value={f.name} maxLength={LIMITS.name} onChangeText={(v) => setF({ ...f, name: cleanText(v, LIMITS.name) })} style={fields.input} /></View>
          <View><Text style={fields.label}>Work email</Text><TextInput value={f.email} maxLength={LIMITS.email} keyboardType="email-address" autoCapitalize="none" placeholder={`name@${COMPANY_DOMAINS[0]}`} placeholderTextColor={colors.placeholder} onChangeText={(v) => setF({ ...f, email: v.replace(/\s/g, '') })} style={fields.input} /></View>
          <View><Text style={fields.label}>Job title</Text><TextInput value={f.title} maxLength={LIMITS.title} onChangeText={(v) => setF({ ...f, title: cleanText(v, LIMITS.title) })} style={fields.input} /></View>
          <View><Text style={fields.label}>Department</Text><ChipRow options={ROLES} value={f.role} onChange={(role) => setF({ ...f, role })} label={(r) => ROLE_LABELS[r]} /></View>
          {err && (f.name || f.email) ? <Text style={{ color: '#B91C1C', fontSize: 12.5 }}>{err}</Text> : null}
          <Hint>No password to set: they sign in with their company Microsoft 365 account and two-factor.</Hint>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
