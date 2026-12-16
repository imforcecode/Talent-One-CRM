import { useCallback, useMemo, useState } from 'react'
import { Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  daySummary, firstName, getAgenda, getJobs, getKpis, getLeaderboard, getNextUp, getPipeline,
  greeting, longDate, searchTalent,
} from '@shared/recruiter-dashboard'
import { colors, tones } from '@shared/theme'
import type { AgendaKind } from '@shared/types'
import { replyDrafts } from '@shared/recruitment'
import { TODAY } from '@shared/comms-data'
import { useRecruitment } from '../../state/recruitment'
import { Avatar, Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { Toast } from '../../components/Toast'
import { useUser } from '../../auth/session'
import { unreadCount } from '@shared/notifications'
import { KpiCards } from './KpiCards'

const AGENDA_ICONS: Record<AgendaKind, React.ComponentProps<typeof Feather>['name']> = {
  call: 'phone', interview: 'video', review: 'briefcase', client: 'users',
}

export function DashboardScreen() {
  const router = useRouter()
  const user = useUser()
  const jobs = getJobs()
  const nextUp = getNextUp()

  const [toast, setToast] = useState<string | null>(null)
  const hideToast = useCallback(() => setToast(null), [])

  // Talent search
  const [jobId, setJobId] = useState(jobs[0].id)
  const [query, setQuery] = useState('')
  const [shortlisted, setShortlisted] = useState<Set<string>>(new Set())
  const matches = useMemo(() => searchTalent(jobId, query), [jobId, query])
  const job = jobs.find((j) => j.id === jobId)!

  function toggleShortlist(id: string, name: string) {
    const next = new Set(shortlisted)
    if (next.has(id)) { next.delete(id); setToast(`${name} removed from the ${job.code} shortlist`) }
    else { next.add(id); setToast(`${name} added to the ${job.code} shortlist`) }
    setShortlisted(next)
  }

  // Replies
  const { state, dispatch } = useRecruitment()
  const replies = replyDrafts(state, TODAY)
  const unread = unreadCount(state, TODAY)
  const [open, setOpen] = useState<(typeof replies)[number] | null>(null)
  const [draft, setDraft] = useState('')

  function sendReply() {
    if (!open) return
    dispatch({ type: 'sendReply', messageId: open.messageId, body: draft, id: `m-${Date.now()}`, at: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` })
    setToast(`Reply sent to ${open.from}`)
    setOpen(null)
  }

  const pipeline = getPipeline()
  const maxStage = Math.max(...pipeline.map((s) => s.count))

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {/* Top bar */}
        <View style={s.topBar}>
          <View style={s.logo}><Feather name="target" size={18} color="#fff" /></View>
          <Text style={s.brand}>Talent One</Text>
          <View style={{ flex: 1 }} />
          <Pressable style={s.iconButton} accessibilityLabel="Search" onPress={() => router.push('/search')}>
            <Feather name="search" size={17} color={colors.text} />
          </Pressable>
          <Pressable style={s.iconButton} accessibilityLabel={`Notifications, ${unread} new`} onPress={() => router.push('/notifications')}>
            <Feather name="bell" size={17} color={colors.text} />
            {unread > 0 && <View style={s.badge}><Text style={s.badgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
          </Pressable>
          <Pressable onPress={() => router.push('/account')} accessibilityLabel="My account" hitSlop={4}>
            <Avatar initials={user.initials} color={user.color} />
          </Pressable>
        </View>

        {/* Greeting */}
        <View style={{ marginTop: 18 }}>
          <Text style={s.h1}>{greeting()}, {firstName(user)}</Text>
          <Text style={s.muted}>{longDate()}</Text>
          <Text style={s.muted}>{daySummary()}</Text>
        </View>

        {/* KPIs */}
        <KpiCards kpis={getKpis()} />

        {/* Next up */}
        {nextUp && (
          <View style={s.section}>
            <SectionHeader title="Next up" action="Calendar" onAction={() => router.push('/calendar')} />
            <Card style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={s.agendaIcon}><Feather name={AGENDA_ICONS[nextUp.kind]} size={18} color={colors.text} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{nextUp.title} · {nextUp.time}</Text>
                  <Text style={ui.subtitle}>{nextUp.with}{nextUp.where ? ` · ${nextUp.where}` : ''}</Text>
                </View>
                {nextUp.status && <Pill label={nextUp.status.label} tone={nextUp.status.tone} />}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                <Button label={nextUp.where === 'Microsoft Teams' ? 'Join Teams' : 'Open'} variant="primary" style={{ flex: 1 }}
                  onPress={() => setToast('Opening Microsoft Teams…')} />
                <Button label="Open brief" style={{ flex: 1 }} onPress={() => setToast('Brief opens once candidate profiles are built')} />
              </View>
            </Card>
          </View>
        )}

        {/* Today */}
        <View style={s.section}>
          <SectionHeader title="Today" />
          <Card>
            {getAgenda().map((a, i) => (
              <View key={a.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Text style={s.time}>{a.time}</Text>
                <View style={s.agendaIcon}><Feather name={AGENDA_ICONS[a.kind]} size={16} color={colors.text} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{a.title}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{a.with}</Text>
                </View>
                {a.status && <Pill label={a.status.label} tone={a.status.tone} />}
              </View>
            ))}
          </Card>
        </View>

        {/* Talent search */}
        <View style={s.section}>
          <SectionHeader title="Talent search" action={`${matches.length} matches`} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
            {jobs.map((j) => {
              const on = j.id === jobId
              return (
                <Pressable key={j.id} onPress={() => setJobId(j.id)} style={[s.chip, on && s.chipOn]} accessibilityState={{ selected: on }}>
                  <Text style={[s.chipText, on && { color: '#fff' }]}>{j.title}</Text>
                  <Text style={[s.chipSub, on && { color: '#C9C6BF' }]}>{j.client}</Text>
                </Pressable>
              )
            })}
          </ScrollView>
          <View style={s.search}>
            <Feather name="search" size={16} color={colors.placeholder} />
            <TextInput value={query} onChangeText={setQuery} placeholder="Narrow by skill, place or name"
              placeholderTextColor={colors.placeholder} style={s.searchInput} autoCorrect={false} />
          </View>
          <Card style={{ marginTop: 10 }}>
            {matches.length === 0 && <Text style={[s.muted, { padding: 16 }]}>No candidates match “{query}”.</Text>}
            {matches.map((m, i) => {
              const on = shortlisted.has(m.candidate.id)
              return (
                <View key={m.candidate.id} style={[{ padding: 14 }, i > 0 && ui.rowDivider]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Avatar initials={m.candidate.initials} color={m.candidate.color} />
                    <View style={{ flex: 1 }}>
                      <Text style={ui.title}>{m.candidate.name}</Text>
                      <Text style={ui.subtitle} numberOfLines={1}>{m.candidate.headline} · {m.candidate.location}</Text>
                    </View>
                    <Text style={s.fit}>{m.fit}%</Text>
                  </View>
                  <View style={s.fitTrack}><View style={[s.fitFill, { width: `${m.fit}%` }]} /></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
                    <Text style={[s.muted, { flex: 1, marginTop: 0 }]}>{m.why}</Text>
                    <Pressable onPress={() => toggleShortlist(m.candidate.id, m.candidate.name)} accessibilityState={{ selected: on }}
                      style={[s.smallButton, on && { backgroundColor: tones.green.bg, borderColor: tones.green.border }]}>
                      {on && <Feather name="check" size={13} color={tones.green.fg} />}
                      <Text style={[s.smallButtonText, on && { color: tones.green.fg }]}>{on ? 'Shortlisted' : 'Shortlist'}</Text>
                    </Pressable>
                  </View>
                </View>
              )
            })}
          </Card>
        </View>

        {/* Replies */}
        <View style={s.section}>
          <SectionHeader title="Replies to review" action="Inbox" onAction={() => router.push('/inbox')} />
          <Card>
            {replies.length === 0 && <Text style={[s.muted, { padding: 16 }]}>All caught up. No drafts waiting.</Text>}
            {replies.map((r, i) => (
              <Pressable key={r.id} onPress={() => { setOpen(r); setDraft(r.draft) }} style={[ui.row, i > 0 && ui.rowDivider]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{r.from}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{r.subject}</Text>
                </View>
                <Pill label="Draft" tone="green" />
              </Pressable>
            ))}
          </Card>
        </View>

        {/* Pipeline */}
        <View style={s.section}>
          <SectionHeader title="Pipeline this month" action="Board" onAction={() => router.push('/matches')} />
          <Card style={{ padding: 16, flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            {pipeline.map((p) => (
              <View key={p.id} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <Text style={s.stageCount}>{p.count}</Text>
                <View style={s.stageTrack}>
                  <View style={{ height: `${Math.max(8, (p.count / maxStage) * 100)}%`, backgroundColor: p.color, borderRadius: 8 }} />
                </View>
                <Text style={s.stageLabel} numberOfLines={1} adjustsFontSizeToFit>{p.label}</Text>
              </View>
            ))}
          </Card>
        </View>

        {/* Leaderboard */}
        <View style={s.section}>
          <SectionHeader title="Leaderboard · December" action="Full board" onAction={() => router.push('/leaderboard')} />
          <Card>
            {getLeaderboard().map((e, i) => {
              const me = e.name === user.name
              return (
                <View key={e.id} style={[ui.row, i > 0 && ui.rowDivider, me && { backgroundColor: tones.blue.bg }]}>
                  <View style={s.rank}><Text style={s.rankText}>{i + 1}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title}>{e.name}{me ? ' · you' : ''}</Text>
                    <Text style={ui.subtitle}>{e.placements} placements</Text>
                  </View>
                  <Text style={[ui.title, { fontVariant: ['tabular-nums'] }]}>{e.revenue}</Text>
                </View>
              )
            })}
          </Card>
        </View>
      </ScrollView>

      {/* Reply editor */}
      <Modal visible={!!open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(null)}>
        {open && (
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
            <View style={s.modalHeader}>
              <Pressable onPress={() => setOpen(null)} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
              <Text style={ui.title} numberOfLines={1}>Reply to {open.from}</Text>
              <Pressable onPress={sendReply} hitSlop={10} disabled={!draft.trim()}>
                <Text style={[ui.link, { color: draft.trim() ? colors.link : colors.placeholder }]}>Send</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
              <View style={s.original}>
                <Text style={ui.subtitle}>{open.subject} · {open.received}</Text>
                <Text style={{ fontSize: 13.5, color: colors.text, marginTop: 4 }}>{open.preview}</Text>
              </View>
              <Text style={[s.muted, { marginTop: 16, marginBottom: 6 }]}>Drafted for you. Edit before sending.</Text>
              <TextInput value={draft} onChangeText={setDraft} multiline style={s.draft} textAlignVertical="top" />
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      <Toast message={toast} onHide={hideToast} />
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 16, paddingBottom: 32 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 16, fontWeight: '700', color: colors.ink },
  iconButton: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger, borderWidth: 1.5, borderColor: '#fff' },
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#DC2626', borderWidth: 2, borderColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 9.5, fontWeight: '700' },
  h1: { fontSize: 24, fontWeight: '700', color: colors.ink, letterSpacing: -0.4 },
  muted: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  section: { marginTop: 22 },
  time: { width: 42, fontSize: 12.5, fontWeight: '600', color: colors.text, fontVariant: ['tabular-nums'] },
  agendaIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#F5F3EF', alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  chipSub: { fontSize: 11, color: colors.textFaint, marginTop: 1 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink },
  fit: { fontSize: 14, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  fitTrack: { height: 5, borderRadius: 3, backgroundColor: colors.border, marginTop: 10 },
  fitFill: { height: 5, borderRadius: 3, backgroundColor: colors.accent },
  smallButton: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  smallButtonText: { fontSize: 12.5, fontWeight: '600', color: colors.ink },
  stageCount: { fontSize: 17, fontWeight: '700', color: colors.ink },
  stageTrack: { width: '100%', height: 80, borderRadius: 8, backgroundColor: '#F5F3EF', justifyContent: 'flex-end', overflow: 'hidden' },
  stageLabel: { fontSize: 10.5, color: colors.textMuted, textAlign: 'center' },
  rank: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 11.5, fontWeight: '600', color: colors.ink },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  original: { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12 },
  draft: { minHeight: 220, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 14, padding: 12, fontSize: 14, lineHeight: 21, color: colors.ink },
})
