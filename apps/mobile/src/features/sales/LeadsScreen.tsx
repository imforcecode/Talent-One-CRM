import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { filterLeads, leadViewsFor, pipelineSummary, randCompact, repOf, type LeadView } from '@shared/sales'
import { scoutReport } from '@shared/scout-report'
import { can } from '@shared/permissions'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { styles as ui } from '../../components/ui'
import { ChipRow, IconButton, ScreenTitle, SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'
import { AddLeadSheet } from './AddLeadSheet'
import { CompanyTile, NextStepLine, StagePill } from './bits'

export function LeadsScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const user = useUser()
  const [query, setQuery] = useState('')
  const views = leadViewsFor(user.role)
  const [view, setView] = useState<LeadView>(views[0]!)
  const canEdit = can(user.role, 'leads.edit')
  const [adding, setAdding] = useState(false)
  const canAdd = can(user.role, 'leads.add')
  const list = useMemo(() => filterLeads(state.leads, { view, query, me: state.userId, meName: user.name, today: TODAY }), [state.leads, view, query, state.userId, user.name])
  const sum = pipelineSummary(state, state.userId, TODAY)
  const hr = canEdit ? null : scoutReport(state)

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(l) => l.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Leads" subtitle={hr ? `${hr.handoffs.length} handed to Sales · ${randCompact(hr.openValue)} still open` : `${sum.openCount} open · ${randCompact(sum.openValue)} pipeline · ${sum.due} due`}
              right={canAdd ? <IconButton icon="plus" label="New lead" onPress={() => setAdding(true)} /> : undefined} />
            <SearchField value={query} onChangeText={setQuery} placeholder="Search company, contact or city" />
            <ChipRow options={views} value={view} onChange={setView} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>No leads here.</Text>}
        renderItem={({ item: l, index }) => (
          <Pressable onPress={() => router.push(`/lead/${l.id}`)} accessibilityLabel={`${l.company}, ${l.stage}`}
            style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
            <CompanyTile name={l.company} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={[ui.title, { flexShrink: 1 }]} numberOfLines={1}>{l.company}</Text>
                {l.hot && <Feather name="zap" size={12} color="#EA580C" accessibilityLabel="Hot" />}
              </View>
              <Text style={ui.subtitle} numberOfLines={1}>
                {randCompact(l.value)} · {l.contact.name}{l.ownerId !== state.userId ? ` · ${repOf(l.ownerId)?.name.split(' ')[0] ?? ''}` : ''}
              </Text>
              <NextStepLine lead={l} />
            </View>
            <StagePill stage={l.stage} />
          </Pressable>
        )}
      />
      {canAdd && <AddLeadSheet visible={adding} onClose={() => setAdding(false)} onAdded={(id) => router.push(`/lead/${id}`)} />}
    </SafeAreaView>
  )
}
