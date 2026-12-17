import { useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { can } from '@shared/permissions'
import { randCompact } from '@shared/sales'
import { SLA_STATUS_LABEL, SLA_STATUS_TONE, SLA_VIEWS, approvalBlock, estimatedFees, filterProposals, policyFlags, type SlaView } from '@shared/sla'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { Pill, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'
import { CompanyTile } from '../sales/bits'

export function ProposalsScreen() {
  const { state } = useRecruitment()
  const user = useUser()
  const router = useRouter()
  const approver = can(user.role, 'sla.approve')
  const [view, setView] = useState<SlaView>(approver ? 'Waiting for approval' : 'All')
  const list = filterProposals(state.proposals, view)
  return (
    <FlatList
      style={{ backgroundColor: colors.canvas }}
      data={list}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      ListHeaderComponent={<View><Text style={[ui.subtitle, { marginBottom: 10 }]}>Sales can only send terms to a client once HR or a manager approves them.</Text><ChipRow options={SLA_VIEWS} value={view} onChange={setView} /></View>}
      ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>Nothing here.</Text>}
      renderItem={({ item: p, index }) => {
        const yours = approver && !approvalBlock(p, user.role, user.name)
        return (
          <Pressable onPress={() => router.push(`/lead/${p.leadId}`)} style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }]}>
            <CompanyTile name={p.company} />
            <View style={{ flex: 1 }}>
              <Text style={ui.title} numberOfLines={1}>{p.company}</Text>
              <Text style={ui.subtitle} numberOfLines={1}>{p.terms.feePct}% · {randCompact(estimatedFees(p.terms))} · from {p.createdBy}</Text>
              {policyFlags(p.terms).length > 0 && <Text style={{ fontSize: 11.5, color: '#C2410C', marginTop: 2 }}>Needs a manager</Text>}
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              {yours && <Pill label="Your turn" tone="amber" />}
              <Pill label={SLA_STATUS_LABEL[p.status]} tone={SLA_STATUS_TONE[p.status]} />
            </View>
          </Pressable>
        )
      }}
    />
  )
}
