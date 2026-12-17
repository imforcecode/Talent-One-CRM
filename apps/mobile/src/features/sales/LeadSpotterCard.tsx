import { useState, type ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { spotLeads } from '@shared/insights'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useCall } from '../../calls/CallProvider'
import { Card, Pill, styles as ui } from '../../components/ui'
import { SearchField } from '../../components/kit'
import { CompanyTile } from './bits'

/** Search your open leads and handoffs. Call when there's a number, email when there isn't. */
export function LeadSpotterCard({ toggle, limit = 5 }: { toggle?: ReactNode; limit?: number }) {
  const { state } = useRecruitment()
  const router = useRouter()
  const { dial } = useCall()
  const [q, setQ] = useState('')
  const on = state.helpersOn['lead-spotter']
  const hits = spotLeads(state.leads.filter((l) => l.ownerId === state.userId), q).slice(0, limit)

  return (
    <Card style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Feather name="target" size={16} color={colors.accent} />
        <Text style={[ui.title, { flex: 1, fontSize: 15 }]}>Lead spotter</Text>
        {toggle}
      </View>
      <Text style={[ui.subtitle, { marginTop: 4 }]}>Search your leads and handoffs from HR and managers. Phone first; an email draft when there's no number.</Text>
      {on && <>
        <SearchField value={q} onChangeText={setQ} placeholder="e.g. logistics, Naledi, Durban" accessibilityLabel="Search leads" />
        <View style={{ gap: 12, marginTop: 12 }}>
          {hits.length === 0 && <Text style={ui.subtitle}>No open leads match.</Text>}
          {hits.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <CompanyTile name={l.company} size={34} />
              <Pressable style={{ flex: 1 }} onPress={() => router.push(`/lead/${l.id}`)}>
                <Text style={ui.title} numberOfLines={1}>{l.company}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{l.contact.name} · {l.handedOverBy ? `from ${l.handedOverBy}` : l.source}</Text>
              </Pressable>
              {l.reach === 'call' ? (
                <Pressable onPress={() => dial(l.contact.phone, `${l.contact.name} · ${l.company}`)} accessibilityLabel={`Call ${l.contact.name}`} style={roundBtn}>
                  <Feather name="phone" size={15} color={colors.ink} />
                </Pressable>
              ) : (
                <Pressable onPress={() => router.push({ pathname: '/compose', params: { to: l.contact.email } })} accessibilityLabel={`Email ${l.contact.name}`} style={roundBtn}>
                  <Feather name="mail" size={15} color={colors.ink} />
                </Pressable>
              )}
            </View>
          ))}
          {hits.some((l) => l.reach === 'email') && <Pill label="Mail icon: no phone number yet" tone="amber" />}
        </View>
      </>}
    </Card>
  )
}

const roundBtn = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center' as const, justifyContent: 'center' as const }
