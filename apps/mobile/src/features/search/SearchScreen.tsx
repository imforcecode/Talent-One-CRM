import { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { useRouter, type Href } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { SEARCH_GROUPS, searchAll, type SearchHit, type SearchKind } from '@shared/search'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { SectionHeader, styles as ui } from '../../components/ui'
import { SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'

const ICON: Record<SearchKind, React.ComponentProps<typeof Feather>['name']> = { candidate: 'user', job: 'briefcase', lead: 'target', client: 'home', message: 'mail', call: 'phone' }

function href(h: SearchHit): Href {
  if (h.kind === 'candidate') return `/candidate/${h.id}`
  if (h.kind === 'job') return `/job/${h.id}`
  if (h.kind === 'lead') return `/lead/${h.id}`
  if (h.kind === 'client') return `/client/${h.id}`
  if (h.kind === 'message') return `/message/${h.id}`
  return `/call/${h.id}`
}

/** Search the whole CRM: candidates, jobs, emails and calls. */
export function SearchScreen() {
  const { state } = useRecruitment()
  const { role } = useUser()
  const router = useRouter()
  const [q, setQ] = useState('')
  const hits = useMemo(() => searchAll(state, q, 4, role), [state, q, role])

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ marginTop: -14 }}>
        <SearchField value={q} onChangeText={setQ} placeholder={role === 'recruitment' ? 'Candidates, jobs, emails, calls' : role === 'it_admin' ? 'Emails, calls' : 'Leads, emails, calls'} autoFocus accessibilityLabel="Search the CRM" />
      </View>
      {q.trim() !== '' && hits.length === 0 && <Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>Nothing matches “{q.trim()}”.</Text>}
      {SEARCH_GROUPS.map((g) => {
        const group = hits.filter((h) => h.kind === g.kind)
        if (!group.length) return null
        return (
          <View key={g.kind} style={{ marginTop: 18 }}>
            <SectionHeader title={g.label} />
            <View>
              {group.map((h, i) => (
                <Pressable key={h.id} onPress={() => router.push(href(h))}
                  style={({ pressed }) => [listItem(i, group.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
                  <Feather name={ICON[h.kind]} size={16} color={colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title} numberOfLines={1}>{h.title}</Text>
                    <Text style={ui.subtitle} numberOfLines={1}>{h.detail}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        )
      })}
    </ScrollView>
  )
}
