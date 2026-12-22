import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { CANDIDATE_STATUSES, STATUS_TONE, filterCandidates } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { CandidateStatus } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { Avatar, Pill, styles as ui } from '../../components/ui'
import { ChipRow, IconButton, ScreenTitle, SearchField } from '../../components/kit'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { AddCandidateSheet } from './AddCandidateSheet'

const FILTERS = ['All', ...CANDIDATE_STATUSES] as const

export function CandidatesScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<CandidateStatus | 'All'>('All')
  const [adding, setAdding] = useState(false)
  const canAdd = can(useUser().role, 'candidates.add')
  const list = useMemo(() => filterCandidates(state.candidates, { query, status }), [state.candidates, query, status])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Candidates" subtitle={`${state.candidates.length} in your talent pool`}
              right={canAdd ? <IconButton icon="user-plus" label="Add candidate" onPress={() => setAdding(true)} /> : undefined} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Search name, skill or place" />
            <ChipRow options={FILTERS} value={status} onChange={setStatus} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>No candidates match.</Text>}
        renderItem={({ item: c, index }) => (
          <Pressable onPress={() => router.push(`/candidate/${c.id}`)}
            style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
            <Avatar initials={c.initials} color={c.color} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{c.name}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{[c.headline, c.location].filter(Boolean).join(' · ')}</Text>
            </View>
            <Pill label={c.status} tone={STATUS_TONE[c.status]} />
          </Pressable>
        )}
      />
      {canAdd && <AddCandidateSheet visible={adding} onClose={() => setAdding(false)} onAdded={(id) => router.push(`/candidate/${id}`)} />}
    </SafeAreaView>
  )
}

/** Rows that join into one rounded card. */
export function listItem(index: number, count: number) {
  return {
    flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: colors.surface, borderColor: colors.border, borderLeftWidth: 1, borderRightWidth: 1,
    borderTopWidth: 1, borderTopColor: index === 0 ? colors.border : '#F3F1ED',
    borderBottomWidth: index === count - 1 ? 1 : 0,
    borderTopLeftRadius: index === 0 ? 18 : 0, borderTopRightRadius: index === 0 ? 18 : 0,
    borderBottomLeftRadius: index === count - 1 ? 18 : 0, borderBottomRightRadius: index === count - 1 ? 18 : 0,
  }
}
