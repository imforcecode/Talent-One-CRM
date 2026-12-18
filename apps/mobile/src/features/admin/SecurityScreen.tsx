import { useState } from 'react'
import { ScrollView, Switch, Text, View, Pressable } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { SECURITY_AGENTS } from '@shared/security-data'
import { ALERT_STATUS_LABEL, ALERT_VIEWS, agentStatus, filterAlerts, threatLevel, whenLabel, type AlertStatus, type AlertView } from '@shared/security'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow } from '../../components/kit'
import { AGENT_ICONS, Hint, SeverityDot, SeverityPill, useActor } from './bits'

export function SecurityScreen() {
  const { state, dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const params = useLocalSearchParams<{ alert?: string }>()
  const [view, setView] = useState<AlertView>('Needs attention')
  const [open, setOpen] = useState<string | undefined>(params.alert)
  const list = filterAlerts(state.alerts, view)
  const threat = threatLevel(state.alerts)
  const setStatus = (id: string, status: AlertStatus) => { dispatch({ type: 'setAlertStatus', id, status, ...actor() }); toast(`Alert marked ${ALERT_STATUS_LABEL[status].toLowerCase()}`) }

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
      <Text style={ui.subtitle}>Threat level: <Text style={{ fontWeight: '700', color: colors.ink }}>{threat.label}</Text>. AI agents watch sign-ins, access, personal data, code, secrets and app health.</Text>
      <View>
        <SectionHeader title="Alerts" />
        <ChipRow options={ALERT_VIEWS} value={view} onChange={setView} />
        <Card>
          {list.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing here.</Text>}
          {list.map((a, i) => (
            <View key={a.id} style={[i > 0 && ui.rowDivider]}>
              <Pressable onPress={() => setOpen(open === a.id ? undefined : a.id)} style={[ui.row, { alignItems: 'flex-start' }]} accessibilityRole="button">
                <SeverityDot s={a.severity} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{a.title}</Text>
                  <Text style={ui.subtitle}>{ALERT_STATUS_LABEL[a.status]} · {whenLabel(a.at, TODAY)}</Text>
                </View>
                <SeverityPill s={a.severity} />
              </Pressable>
              {open === a.id && (
                <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
                  <Text style={{ fontSize: 13.5, color: colors.ink, lineHeight: 19 }}>{a.detail}</Text>
                  <View style={{ backgroundColor: tones.lavender.bg, borderRadius: 12, padding: 12, gap: 4 }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: tones.lavender.fg }}>What the agent thinks</Text>
                    <Text style={{ fontSize: 13, color: colors.ink }}>{a.summary}</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: tones.lavender.fg, marginTop: 6 }}>Suggested next step</Text>
                    <Text style={{ fontSize: 13, color: colors.ink }}>{a.action}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {a.status === 'open' && <Button label="Look into it" onPress={() => setStatus(a.id, 'investigating')} />}
                    {(a.status === 'open' || a.status === 'investigating') && <>
                      <Button label="Resolved" variant="primary" onPress={() => setStatus(a.id, 'resolved')} />
                      <Button label="Dismiss" onPress={() => setStatus(a.id, 'dismissed')} />
                    </>}
                    {(a.status === 'resolved' || a.status === 'dismissed') && <Button label="Reopen" onPress={() => setStatus(a.id, 'open')} />}
                  </View>
                </View>
              )}
            </View>
          ))}
        </Card>
      </View>
      <View>
        <SectionHeader title="AI security agents" />
        <Card>
          {SECURITY_AGENTS.map((g, i) => {
            const on = !!state.agentsOn[g.id]
            const st = agentStatus(state.alerts, g.id)
            return (
              <View key={g.id} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
                <Feather name={AGENT_ICONS[g.icon]} size={17} color={colors.text} style={{ marginTop: 2 }} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={ui.title}>{g.name}</Text>
                  <Text style={ui.subtitle}>{g.watches}</Text>
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>{!on ? <Pill label="Off: not watching" tone="red" /> : st.worst ? <SeverityPill s={st.worst} /> : <Pill label="All clear" tone="green" />}</View>
                </View>
                <Switch value={on} accessibilityLabel={`${g.name} ${on ? 'on' : 'off'}`} onValueChange={() => { dispatch({ type: 'toggleAgent', id: g.id, ...actor() }); toast(`${g.name} turned ${on ? 'off' : 'on'}`) }} />
              </View>
            )
          })}
        </Card>
      </View>
      <View>
        <SectionHeader title="What the agents watch" />
        <Card>
          {state.watchSources.map((w, i) => (
            <View key={w.id} style={[ui.row, i > 0 && ui.rowDivider]}>
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>{w.label}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{w.value}</Text>
              </View>
              <Pill label={w.connected ? 'Connected' : 'Not connected yet'} />
            </View>
          ))}
        </Card>
        <View style={{ marginTop: 8 }}><Hint>Later the agents scan the code repository, the live app and the database directly, so we don’t rely on outside tools. Change these on the desktop app.</Hint></View>
      </View>
    </ScrollView>
  )
}
