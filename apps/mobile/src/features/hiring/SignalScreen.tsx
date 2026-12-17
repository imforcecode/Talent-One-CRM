import { useState } from 'react'
import { Linking, Modal, Share, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { DEFAULT_SALES_OWNER, expectedValue, foundAgo, outreachFor } from '@shared/scout'
import { SALES_TEAM } from '@shared/sales-data'
import { can } from '@shared/permissions'
import { colors, tones } from '@shared/theme'
import type { JobSignal } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { useCall } from '../../calls/CallProvider'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow, fields } from '../../components/kit'
import { CompanyTile } from '../sales/bits'
import { newId, nowStamp } from '../sales/ids'
import { SourceLine, StatusPill } from './bits'

const REASONS = ['They use another agency', 'Not a sector we place', 'Too small', 'Already a client', 'Post is a scam or fake']

export function SignalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const router = useRouter()
  const toast = useToast()
  const { dial } = useCall()
  const [handing, setHanding] = useState(false)
  const [dismissing, setDismissing] = useState(false)
  const s = state.signals.find((x) => x.id === id)

  if (!s) return <View style={{ padding: 24 }}><Text style={ui.subtitle}>This post is no longer listed.</Text></View>

  const pitch = outreachFor(s, { name: user.name, title: user.title, phone: state.account.callerId })
  const active = s.status === 'new' || s.status === 'contacted'
  const contacted = (via: 'call' | 'email') => dispatch({ type: 'contactSignal', signalId: s.id, via, at: nowStamp(), by: user.role, byName: user.name })
  const share = (message: string) => { void Share.share({ message }) }

  return (
    <>
      <Stack.Screen options={{ title: s.company }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CompanyTile name={s.company} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={st.name}>{s.company}</Text>
            <Text style={ui.subtitle}>{s.sector} · {s.city}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              <StatusPill s={s} />
              {s.urgent && <Pill label="Urgent" tone="amber" />}
              <Pill label={`${expectedValue(s)} in fees`} tone="lime" />
            </View>
          </View>
        </View>

        <Card style={{ padding: 14, marginTop: 16 }}>
          <Text style={ui.title}>Hiring {s.roles}</Text>
          <SourceLine s={s} now={`${s.sourceDetail} · found ${foundAgo(s.foundAt, nowStamp())}`} />
          <Text style={[st.body, { marginTop: 10 }]}>{s.angle}</Text>
          <Text style={[ui.subtitle, { marginTop: 8 }]}>
            {s.poolMatches > 0 ? `${s.poolMatches} people in our pool fit. Recruitment holds their profiles; you only see the count.` : 'Nobody in our pool fits yet. Recruitment would start a search.'}
          </Text>
          <Button label="Open the post" style={{ marginTop: 12 }} icon={<Feather name="external-link" size={15} color={colors.ink} />} onPress={() => Linking.openURL(s.url)} />
        </Card>

        {s.status === 'handed' && (
          <Pressable disabled={!s.leadId || !state.leads.some((l) => l.id === s.leadId)} onPress={() => router.push(`/lead/${s.leadId}`)} style={[st.banner, { backgroundColor: tones.green.bg }]}>
            <Feather name="check-circle" size={16} color={tones.green.fg} />
            <Text style={[st.bannerText, { color: tones.green.fg }]}>Handed to Sales by {s.actedBy}. They own the follow-up now.</Text>
          </Pressable>
        )}
        {s.status === 'dismissed' && (
          <View style={[st.banner, { backgroundColor: tones.neutral.bg }]}>
            <Feather name="x-circle" size={16} color={tones.neutral.fg} />
            <Text style={[st.bannerText, { color: tones.neutral.fg }]}>Dismissed: {s.dismissReason}</Text>
            <Pressable onPress={() => { dispatch({ type: 'reopenSignal', signalId: s.id, by: user.role }); toast('Reopened') }} hitSlop={8}><Text style={ui.link}>Reopen</Text></Pressable>
          </View>
        )}

        <View style={st.section}>
          <SectionHeader title="Who to contact" />
          <Card>
            <View style={ui.row}>
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>{s.contact.name}</Text>
                <Text style={ui.subtitle}>{s.contact.title}</Text>
                <Text style={[ui.subtitle, { fontSize: 11.5 }]}>{s.contact.foundOn}</Text>
              </View>
            </View>
            <View style={[ui.row, ui.rowDivider]}>
              <Text style={[st.body, { flex: 1 }]} selectable>{s.contact.phone || 'No phone number found'}</Text>
            </View>
            <View style={[ui.row, ui.rowDivider]}>
              <Text style={[st.body, { flex: 1 }]} selectable>{s.contact.email || 'No email found'}</Text>
            </View>
          </Card>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            {!!s.contact.phone && (
              <Button label="Call" style={{ flex: 1 }} icon={<Feather name="phone" size={15} color={colors.ink} />}
                onPress={() => { contacted('call'); dial(s.contact.phone, `${s.contact.name}, ${s.company}`) }} />
            )}
            {!!s.contact.email && (
              <Button label="Email" style={{ flex: 1 }} icon={<Feather name="mail" size={15} color={colors.ink} />}
                onPress={() => { contacted('email'); router.push({ pathname: '/compose', params: { signal: s.id } }) }} />
            )}
          </View>
        </View>

        <View style={st.section}>
          <SectionHeader title="What to say on the call" action="Share" onAction={() => share(pitch.call.join('\n'))} />
          <Card style={{ padding: 14, gap: 8 }}>
            {pitch.call.map((line, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={st.step}>{i + 1}</Text>
                <Text style={[st.body, { flex: 1 }]}>{line}</Text>
              </View>
            ))}
          </Card>
          <Card style={{ padding: 14, gap: 6, marginTop: 10, backgroundColor: tones.amber.bg, borderColor: tones.amber.border }}>
            {pitch.tips.map((t) => (
              <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
                <Feather name="info" size={13} color={tones.amber.fg} style={{ marginTop: 2 }} />
                <Text style={[st.body, { flex: 1, color: tones.amber.fg }]}>{t}</Text>
              </View>
            ))}
          </Card>
        </View>

        <View style={st.section}>
          <SectionHeader title="The email" action="Share" onAction={() => share(`${pitch.emailSubject}\n\n${pitch.emailBody}`)} />
          <Card style={{ padding: 14 }}>
            <Text style={ui.title}>{pitch.emailSubject}</Text>
            <Text style={[st.body, { marginTop: 8, color: colors.text }]}>{pitch.emailBody}</Text>
          </Card>
        </View>

        {active && (
          <View style={{ gap: 8, marginTop: 22 }}>
            {can(user.role, 'leads.add') && (
              <Button label="Hand to Sales" variant="primary" icon={<Feather name="send" size={15} color="#fff" />} onPress={() => setHanding(true)} />
            )}
            <Button label="Not for us" icon={<Feather name="x" size={15} color={colors.ink} />} onPress={() => setDismissing(true)} />
          </View>
        )}
      </ScrollView>
      <HandSheet s={s} visible={handing} onClose={() => setHanding(false)} />
      <DismissSheet visible={dismissing} onClose={() => setDismissing(false)} onPick={(reason) => {
        dispatch({ type: 'dismissSignal', signalId: s.id, reason, at: nowStamp(), by: user.role, byName: user.name })
        setDismissing(false)
        toast('Dismissed. The scout will learn from it.')
      }} />
    </>
  )
}

function HandSheet({ s, visible, onClose }: { s: JobSignal; visible: boolean; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const mine = user.role === 'sales'
  const [owner, setOwner] = useState(mine ? state.userId : DEFAULT_SALES_OWNER)
  const rep = SALES_TEAM.find((r) => r.id === owner)

  function hand() {
    dispatch({ type: 'handSignalToSales', signalId: s.id, leadId: newId('ld'), ownerId: owner, at: nowStamp(), by: user.role, byName: user.name })
    toast(mine ? `${s.company} added to your leads` : `${s.company} handed to ${rep?.name ?? 'Sales'}`)
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>{mine ? 'Add to my leads' : 'Hand to Sales'}</Text>
          <Pressable onPress={hand} hitSlop={10}><Text style={ui.link}>{mine ? 'Add' : 'Hand over'}</Text></Pressable>
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <Text style={ui.subtitle}>
            This makes a lead for {s.company} worth about {expectedValue(s)}, with {s.contact.name} as the contact and the post linked in its history.
          </Text>
          {!mine && (
            <View>
              <Text style={fields.label}>Sales rep</Text>
              <ChipRow options={SALES_TEAM.map((r) => r.id)} value={owner} onChange={setOwner} label={(id) => SALES_TEAM.find((r) => r.id === id)!.name} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  )
}

function DismissSheet({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (reason: string) => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Why not?</Text>
          <View style={{ width: 44 }} />
        </View>
        <Text style={[ui.subtitle, { padding: 16, paddingBottom: 4 }]}>The reason teaches the scout what to skip. You can reopen it later.</Text>
        {REASONS.map((r, i) => (
          <Pressable key={r} onPress={() => onPick(r)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <Text style={[ui.title, { flex: 1, fontWeight: '500' }]}>{r}</Text>
            <Feather name="chevron-right" size={16} color={colors.placeholder} />
          </Pressable>
        ))}
      </SafeAreaView>
    </Modal>
  )
}

const st = StyleSheet.create({
  name: { fontSize: 20, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  section: { marginTop: 20 },
  body: { fontSize: 13.5, lineHeight: 19, color: colors.ink },
  step: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.surfaceMuted, textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.text, lineHeight: 18, overflow: 'hidden' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, marginTop: 14 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
})
