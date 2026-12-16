import { useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { Stack, useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { durationLabel, relativeDay } from '@shared/recruitment'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'

const FILTERS = ['All', 'Recorded', 'Missed'] as const
export const DIRECTION_ICON = { Outgoing: 'phone-outgoing', Incoming: 'phone-incoming', Missed: 'phone-missed' } as const

export function CallsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const list = state.calls
    .filter((c) => filter === 'All' || (filter === 'Recorded' ? c.recorded : c.direction === 'Missed'))
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))

  return (
    <>
    <Stack.Screen options={{ headerRight: () => (
      <Pressable onPress={() => router.push('/dialler')} hitSlop={8} accessibilityLabel="Open the dialler"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#16A34A', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 }}>
        <Feather name="phone" size={14} color="#fff" />
        <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>Dial</Text>
      </Pressable>
    ) }} />
    <FlatList
      style={{ backgroundColor: colors.canvas }}
      data={list}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      ListHeaderComponent={
        <View>
          <Text style={ui.subtitle}>Calls are recorded automatically to CRM storage, with a notice to the caller, then summarised for you.</Text>
          <ChipRow options={FILTERS} value={filter} onChange={setFilter} />
        </View>
      }
      ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>No calls here.</Text>}
      renderItem={({ item: c, index }) => {
        const missed = c.direction === 'Missed'
        return (
          <Pressable onPress={() => router.push(`/call/${c.id}`)}
            style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
            <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: missed ? '#FEF2F2' : '#EAF8F2' }}>
              <Feather name={DIRECTION_ICON[c.direction]} size={16} color={missed ? '#DC2626' : '#0F766E'} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[ui.title, missed && { color: '#B91C1C' }]} numberOfLines={1}>{c.contact}</Text>
              <Text style={ui.subtitle}>{relativeDay(c.date, TODAY)} · {c.time} · {durationLabel(c.duration)}</Text>
            </View>
            {c.recorded && <Pill label="Recorded" tone="blue" />}
          </Pressable>
        )
      }}
    />
    </>
  )
}
