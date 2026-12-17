import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { HEALTH_TONE, randCompact } from '@shared/sales'
import { colors } from '@shared/theme'
import type { ClientHealth } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow, ScreenTitle, SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'
import { CompanyTile } from './bits'

const FILTERS = ['All', 'Healthy', 'Watch', 'At risk'] as const

export function ClientsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [health, setHealth] = useState<ClientHealth | 'All'>('All')
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return state.clients
      .filter((c) => health === 'All' || c.health === health)
      .filter((c) => !q || [c.company, c.sector, c.city, ...c.contacts.map((p) => p.name)].some((x) => x.toLowerCase().includes(q)))
  }, [state.clients, query, health])
  const revenue = state.clients.reduce((n, c) => n + c.revenueYtd, 0)

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Clients" subtitle={`${state.clients.length} accounts · ${randCompact(revenue)} invoiced this year`} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Search company, contact or city" />
            <ChipRow options={FILTERS} value={health} onChange={setHealth} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>No clients match.</Text>}
        renderItem={({ item: c, index }) => (
          <Pressable onPress={() => router.push(`/client/${c.id}`)}
            style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
            <CompanyTile name={c.company} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title} numberOfLines={1}>{c.company}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{c.placementsYtd} placements · {randCompact(c.revenueYtd)} · renews {c.renewal}</Text>
              {c.requestedRoles.length > 0 && <Text style={[ui.subtitle, { color: '#B45309' }]} numberOfLines={1}>{c.requestedRoles.length} roles waiting for Recruitment</Text>}
            </View>
            <Pill label={c.health} tone={HEALTH_TONE[c.health]} />
          </Pressable>
        )}
      />
    </SafeAreaView>
  )
}
