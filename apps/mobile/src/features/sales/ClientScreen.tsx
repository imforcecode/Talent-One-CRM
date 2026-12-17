import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { HEALTH_TONE, clientJobs, randCompact, repOf } from '@shared/sales'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { useCall } from '../../calls/CallProvider'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { TextBox, fields } from '../../components/kit'
import { CompanyTile } from './bits'
import { Timeline } from './Timeline'
import { newId, nowStamp } from './ids'

export function ClientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state } = useRecruitment()
  const router = useRouter()
  const { dial } = useCall()
  const [asking, setAsking] = useState(false)
  const client = state.clients.find((c) => c.id === id)

  if (!client) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>Client not found.</Text></View>

  const jobs = clientJobs(state, client)
  const daysToRenewal = Math.round((Date.parse(client.renewal) - Date.parse(TODAY)) / 86_400_000)

  return (
    <>
      <Stack.Screen options={{ title: client.company }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CompanyTile name={client.company} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{client.company}</Text>
            <Text style={ui.subtitle}>{client.sector} · {client.city} · client since {client.since.slice(0, 4)}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              <Pill label={client.health} tone={HEALTH_TONE[client.health]} />
              <Pill label={`Owner ${repOf(client.ownerId)?.name ?? '—'}`} />
            </View>
          </View>
        </View>

        {daysToRenewal >= 0 && daysToRenewal <= 30 && (
          <View style={[s.banner, { backgroundColor: tones.red.bg }]}>
            <Feather name="alert-triangle" size={16} color={tones.red.fg} />
            <Text style={[s.bannerText, { color: tones.red.fg }]}>Agreement renews in {daysToRenewal} days ({client.renewal})</Text>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Stat label="Placements this year" value={String(client.placementsYtd)} bg={tones.teal.bg} />
          <Stat label="Invoiced this year" value={randCompact(client.revenueYtd)} bg={tones.lavender.bg} />
        </View>

        <View style={s.section}>
          <SectionHeader title="Contacts" />
          <Card>
            {client.contacts.map((p, i) => (
              <View key={p.email || p.name} style={[ui.row, i > 0 && ui.rowDivider]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{p.name}</Text>
                  <Text style={ui.subtitle}>{p.title}</Text>
                </View>
                {!!p.phone && (
                  <Pressable onPress={() => dial(p.phone, p.name)} accessibilityLabel={`Call ${p.name}`} hitSlop={6} style={s.round}>
                    <Feather name="phone" size={15} color={colors.ink} />
                  </Pressable>
                )}
                {!!p.email && (
                  <Pressable onPress={() => router.push({ pathname: '/compose', params: { to: p.email } })} accessibilityLabel={`Email ${p.name}`} hitSlop={6} style={s.round}>
                    <Feather name="mail" size={15} color={colors.ink} />
                  </Pressable>
                )}
              </View>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Roles and jobs" action="Ask for roles" onAction={() => setAsking(true)} />
          <Card>
            {client.requestedRoles.map((r, i) => (
              <View key={r} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Feather name="clock" size={15} color="#B45309" />
                <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>{r}</Text>
                <Pill label="Waiting for Recruitment" tone="amber" />
              </View>
            ))}
            {jobs.map((j, i) => (
              <Pressable key={j.id} onPress={() => router.push(`/job/${j.id}`)} style={[ui.row, (i > 0 || client.requestedRoles.length > 0) && ui.rowDivider]}>
                <Feather name="briefcase" size={15} color={colors.text} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{j.title}</Text>
                  <Text style={ui.subtitle}>{j.code} · {j.status}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.placeholder} />
              </Pressable>
            ))}
            {jobs.length === 0 && client.requestedRoles.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No open roles right now.</Text>}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Agreement" />
          <Card style={{ padding: 16 }}>
            <Text style={ui.title}>{client.terms}</Text>
            <Text style={ui.subtitle}>Renews {client.renewal}</Text>
          </Card>
        </View>

        <Timeline target={{ kind: 'client', id: client.id }} activity={client.activity} />
      </ScrollView>
      <AskRolesSheet clientId={client.id} company={client.company} visible={asking} onClose={() => setAsking(false)} />
    </>
  )
}

function Stat({ label, value, bg }: { label: string; value: string; bg: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: bg, borderRadius: 18, padding: 14 }}>
      <Text style={{ fontSize: 12, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontSize: 21, fontWeight: '700', color: colors.ink, marginTop: 4 }}>{value}</Text>
    </View>
  )
}

function AskRolesSheet({ clientId, company, visible, onClose }: { clientId: string; company: string; visible: boolean; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [roles, setRoles] = useState('')

  function send() {
    if (!roles.trim()) return
    dispatch({ type: 'requestRoles', clientId, roles: roles.trim(), at: nowStamp(), byName: user.name, taskId: newId('t') })
    toast('Sent to Recruitment as a task')
    setRoles('')
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>New roles for {company}</Text>
          <Pressable onPress={send} hitSlop={10} disabled={!roles.trim()}><Text style={[ui.link, { color: roles.trim() ? colors.link : colors.placeholder }]}>Send</Text></Pressable>
        </View>
        <View style={{ padding: 16, gap: 10 }}>
          <Text style={fields.label}>What does the client need?</Text>
          <TextBox value={roles} onChangeText={setRoles} placeholder={'e.g. 3 boilermakers, start February\n1 safety officer'} autoFocus />
          <Text style={ui.subtitle}>One role per line. Recruitment gets a task to open the jobs.</Text>
          <Button label="Send to Recruitment" variant="primary" onPress={send} disabled={!roles.trim()} style={!roles.trim() && { opacity: 0.4 }} />
        </View>
      </SafeAreaView>
    </Modal>
  )
}

const s = StyleSheet.create({
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  section: { marginTop: 20 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginTop: 14 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  round: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
})
