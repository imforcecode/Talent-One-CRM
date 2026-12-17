import { useState } from 'react'
import { Pressable, ScrollView, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { ALL_HELPERS, buildShortlist, helperLogFor, helperStat, helpersFor, type Helper } from '@shared/insights'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { useUser } from '../../auth/session'
import { LeadSpotterCard } from '../sales/LeadSpotterCard'
import { ScoutCard } from '../hiring/ScoutCard'

const ICONS: Record<Helper['icon'], React.ComponentProps<typeof Feather>['name']> = {
  file: 'file-text', mail: 'mail', users: 'users', phone: 'phone', star: 'star', shield: 'shield', target: 'target', clock: 'clock',
}

export function HelpersScreen() {
  const { state } = useRecruitment()
  const role = useUser().role
  const helpers = helpersFor(role)
  const featured = role === 'sales' ? 'lead-spotter' : role === 'hr' || role === 'management' ? 'job-scout' : role === 'recruitment' ? 'shortlist-builder' : null
  const on = helpers.filter((h) => state.helpersOn[h.id]).length
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
      <Text style={ui.subtitle}>{on} of {helpers.length} on. They do the busywork, and you approve anything that leaves the CRM.</Text>
      {featured === 'lead-spotter' ? <LeadSpotterCard toggle={<HelperSwitch id="lead-spotter" />} />
        : featured === 'job-scout' ? <ScoutCard toggle={<HelperSwitch id="job-scout" />} /> : featured === 'shortlist-builder' ? <ShortlistBuilder /> : null}
      <View style={{ gap: 10 }}>
        {helpers.filter((h) => h.id !== featured).map((h) => <HelperCard key={h.id} h={h} />)}
      </View>
      <View>
        <SectionHeader title="What they did recently" />
        <Card>
          {helperLogFor(role).map((l, i) => (
            <View key={l.id} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent, marginTop: 6 }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, color: colors.ink }}>{l.text}</Text>
                <Text style={ui.subtitle}>{l.helper} · {l.when}</Text>
              </View>
            </View>
          ))}
        </Card>
      </View>
    </ScrollView>
  )
}

function HelperSwitch({ id }: { id: Helper['id'] }) {
  const { state, dispatch } = useRecruitment()
  return (
    <Switch value={state.helpersOn[id]} onValueChange={() => dispatch({ type: 'toggleHelper', helperId: id })}
      trackColor={{ true: colors.accent, false: "#D6D3CD" }} thumbColor="#fff" {...{ activeThumbColor: "#fff" }}
      accessibilityLabel={ALL_HELPERS.find((h) => h.id === id)!.name} />
  )
}

function ShortlistBuilder() {
  const { state, dispatch } = useRecruitment()
  const router = useRouter()
  const toast = useToast()
  const jobs = state.jobs.filter((j) => j.status === 'Open')
  const [jobId, setJobId] = useState(jobs[0]?.id ?? '')
  const job = jobs.find((j) => j.id === jobId)
  const picks = buildShortlist(state, jobId)
  const on = state.helpersOn['shortlist-builder']

  function add(ids: string[]) {
    ids.forEach((candidateId) => dispatch({ type: 'addToJob', candidateId, jobId }))
    toast(`${ids.length} added to ${job?.code} as Sourced`)
  }

  return (
    <Card style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Feather name="zap" size={16} color={colors.accent} />
        <Text style={[ui.title, { flex: 1, fontSize: 15 }]}>Shortlist builder</Text>
        <HelperSwitch id="shortlist-builder" />
      </View>
      <Text style={[ui.subtitle, { marginTop: 4 }]}>Picks the best people in your talent pool for a job and says why.</Text>
      {on && <>
        <ChipRow options={jobs.map((j) => j.id)} value={jobId} onChange={setJobId} label={(id) => jobs.find((j) => j.id === id)!.title} />
        {picks.length === 0 ? (
          <Pressable onPress={() => router.push(`/matches?job=${jobId}`)}>
            <Text style={[ui.subtitle, { fontSize: 13 }]}>Everyone who fits is already on this job. <Text style={ui.link}>Open the board</Text></Text>
          </Pressable>
        ) : (
          <View style={{ gap: 10 }}>
            {picks.map((p) => (
              <View key={p.candidate.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar initials={p.candidate.initials} color={p.candidate.color} size={34} />
                <Pressable style={{ flex: 1 }} onPress={() => router.push(`/candidate/${p.candidate.id}`)}>
                  <Text style={ui.title}>{p.candidate.name} · {p.fit}%</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{p.why}</Text>
                </Pressable>
                <Pressable onPress={() => add([p.candidate.id])} accessibilityLabel={`Add ${p.candidate.name}`}
                  style={{ width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
                  <Feather name="plus" size={16} color={colors.ink} />
                </Pressable>
              </View>
            ))}
            {picks.length > 1 && <Button label={`Add all ${picks.length}`} variant="primary" onPress={() => add(picks.map((p) => p.candidate.id))} />}
          </View>
        )}
      </>}
    </Card>
  )
}

function HelperCard({ h }: { h: Helper }) {
  const { state } = useRecruitment()
  const router = useRouter()
  const on = state.helpersOn[h.id]
  return (
    <Card style={{ padding: 16, gap: 8, opacity: on ? 1 : 0.7 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name={ICONS[h.icon]} size={16} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ui.title}>{h.name}</Text>
          <Text style={ui.subtitle}>Last run {h.lastRun}</Text>
        </View>
        <HelperSwitch id={h.id} />
      </View>
      <Text style={{ fontSize: 13, lineHeight: 19, color: colors.text }}>{h.description}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pill label={on ? helperStat(state, h.id) : 'Off'} tone={on ? 'blue' : 'neutral'} />
        {h.path && <Pressable hitSlop={8} onPress={() => router.push(h.path!)}><Text style={ui.link}>Open</Text></Pressable>}
      </View>
    </Card>
  )
}
