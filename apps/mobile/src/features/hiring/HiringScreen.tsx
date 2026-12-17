import { useMemo, useState } from 'react'
import { FlatList, Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { SIGNAL_VIEWS, expectedValue, filterSignals, foundAgo, scoutStats, type SignalView } from '@shared/scout'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { styles as ui } from '../../components/ui'
import { ChipRow, ScreenTitle, SearchField } from '../../components/kit'
import { listItem } from '../candidates/CandidatesScreen'
import { CompanyTile } from '../sales/bits'
import { nowStamp } from '../sales/ids'
import { SourceLine, StatusPill } from './bits'
import { BulkHandSheet } from './BulkHandSheet'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { Button } from '../../components/ui'
import { IconButton } from '../../components/kit'

/** Companies the scout found hiring: HR and Sales start here. */
export function HiringScreen() {
  const { state } = useRecruitment()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [view, setView] = useState<SignalView>('New')
  const list = useMemo(() => filterSignals(state.signals, view, query), [state.signals, view, query])
  const st = scoutStats(state, TODAY)
  const now = nowStamp()
  const on = state.helpersOn['job-scout']
  const canHand = can(useUser().role, 'leads.add')
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [bulk, setBulk] = useState(false)
  const chosen = state.signals.filter((s) => picked.includes(s.id) && (s.status === 'new' || s.status === 'contacted'))
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View>
            <ScreenTitle title="Companies hiring" subtitle={`${st.newCount} new · ${st.urgent} urgent · ${st.headcountOpen} people needed`}
              right={canHand ? <IconButton icon={selecting ? 'x' : 'check-square'} label={selecting ? 'Stop selecting' : 'Select several'} onPress={() => { setSelecting(!selecting); setPicked([]) }} /> : undefined} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? '#16A34A' : colors.placeholder }} />
              <Text style={[ui.subtitle, { marginTop: 0, flex: 1 }]}>
                {on ? 'The scout checks job boards, company sites, news, LinkedIn, Facebook and X every 10 minutes.' : 'The job post scout is off. Turn it on in Smart Helpers.'}
              </Text>
            </View>
            <SearchField value={query} onChangeText={setQuery} placeholder="Search company, role or city" />
            <ChipRow options={SIGNAL_VIEWS} value={view} onChange={setView} />
          </View>
        }
        ListEmptyComponent={<Text style={[ui.subtitle, { textAlign: 'center', padding: 32 }]}>Nothing here right now.</Text>}
        renderItem={({ item: s, index }) => {
          const pickable = s.status === 'new' || s.status === 'contacted'
          const isOn = picked.includes(s.id)
          return (
          <Pressable onPress={() => (selecting ? pickable && toggle(s.id) : router.push(`/signal/${s.id}`))}
            accessibilityLabel={`${s.company} hiring ${s.roles}`} accessibilityState={selecting ? { checked: isOn, disabled: !pickable } : undefined}
            style={({ pressed }) => [listItem(index, list.length), pressed && { backgroundColor: colors.surfaceMuted }, selecting && !pickable && { opacity: 0.45 }]}>
            {selecting && <Feather name={isOn ? 'check-square' : 'square'} size={20} color={isOn ? colors.ink : colors.placeholder} />}
            <CompanyTile name={s.company} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={[ui.title, { flexShrink: 1 }]} numberOfLines={1}>{s.company}</Text>
                {s.urgent && <Feather name="zap" size={12} color="#EA580C" accessibilityLabel="Urgent" />}
              </View>
              <Text style={ui.subtitle} numberOfLines={1}>{s.roles} · {s.city}</Text>
              <SourceLine s={s} now={`${foundAgo(s.foundAt, now)} · ${expectedValue(s)}`} />
            </View>
            <StatusPill s={s} />
          </Pressable>
          )
        }}
      />
      {selecting && chosen.length > 0 && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
          <Button variant="primary" label={`Hand ${chosen.length} to Sales`} icon={<Feather name="users" size={15} color="#fff" />} onPress={() => setBulk(true)} />
        </View>
      )}
      <BulkHandSheet signals={chosen} visible={bulk} onClose={() => setBulk(false)} onDone={() => { setBulk(false); setPicked([]); setSelecting(false) }} />
    </SafeAreaView>
  )
}
