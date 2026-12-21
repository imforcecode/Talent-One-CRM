import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { colors } from '@shared/theme'
import {
  CALL_DIRECTIONS, CALL_PERIODS, callLogKpis, callLogPrintHtml, callLogToCsv, clockDuration, csvFileName, departmentLabel,
  filterCallLog, periodRange, rangeLabel, scopeLabel, shortDate, talkTime, totalsByExtension,
  type CallDirectionFilter, type CallLogEntry, type CallLogFilter, type CallPeriod,
} from '@shared/call-records'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { ChipRow, SearchField } from '../../components/kit'
import { KpiCards } from '../dashboard/KpiCards'
import { nowStamp } from '../sales/ids'
import { CallRecordSheet } from './CallRecordSheet'
import { printReport, shareCsv, sharePdf } from './share'

const PERIODS = CALL_PERIODS.filter((p) => p !== 'Custom')
const VIEWS = ['Live log', 'Archived'] as const
const PAGE = 30

/** HR and managers: every call on every extension. Export, print and look after the log. */
export function CallRecordsScreen() {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [period, setPeriod] = useState<CallPeriod>('This month')
  const [ext, setExt] = useState('All')
  const [direction, setDirection] = useState<CallDirectionFilter>('All')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<(typeof VIEWS)[number]>('Live log')
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState<string | null>(null)

  const range = periodRange(period, TODAY)
  const filter: CallLogFilter = { ...range, exts: ext === 'All' ? [] : [ext], direction, query, archived: view === 'Archived' }
  const list = useMemo(() => filterCallLog(state.callLog, filter), [state.callLog, range.from, range.to, ext, direction, query, view]) // eslint-disable-line react-hooks/exhaustive-deps
  const byExt = totalsByExtension(list, state.extensions)
  const scope = scopeLabel(filter)
  const actor = () => ({ by: user.role, byName: user.name, at: nowStamp() })
  const html = () => callLogPrintHtml(list, { range, scope, printedBy: user.name, printedAt: nowStamp(), extensions: state.extensions })
  const logged = (what: 'CSV' | 'Print' | 'PDF') => dispatch({ type: 'callLogExported', what, count: list.length, scope: `${rangeLabel(range)} · ${scope}`, ...actor() })

  async function run(what: 'CSV' | 'Print' | 'PDF') {
    try {
      if (what === 'CSV') await shareCsv(callLogToCsv(list), csvFileName(range))
      else if (what === 'Print') await printReport(html())
      else await sharePdf(html())
      logged(what)
    } catch {
      toast(what === 'CSV' ? "Couldn't export the calls" : "Couldn't open printing")
    }
  }

  const openCall = state.callLog.find((c) => c.id === open)
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.subtitle}>Every call on every extension · {rangeLabel(range)}</Text>
      <ChipRow options={PERIODS} value={period} onChange={(p) => { setPeriod(p); setShown(PAGE) }} />
      <ChipRow options={['All', ...state.extensions.map((e) => e.ext)]} value={ext} onChange={(v) => { setExt(v); setShown(PAGE) }}
        label={(v) => (v === 'All' ? 'All extensions' : `${v} · ${state.extensions.find((e) => e.ext === v)?.name.split(' ')[0] ?? ''}`)} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="Export" icon={<Feather name="download" size={15} color="#fff" />} variant="primary" style={{ flex: 1 }} onPress={() => run('CSV')} disabled={!list.length} />
        <Button label="Print" icon={<Feather name="printer" size={15} color={colors.ink} />} style={{ flex: 1 }} onPress={() => run('Print')} disabled={!list.length} />
        <Button label="PDF" icon={<Feather name="share" size={15} color={colors.ink} />} style={{ flex: 1 }} onPress={() => run('PDF')} disabled={!list.length} />
      </View>

      <KpiCards kpis={callLogKpis(list, range)} />

      <View style={s.section}>
        <SectionHeader title="By extension" action={ext !== 'All' ? 'All extensions' : undefined} onAction={() => setExt('All')} />
        <Card>
          {byExt.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No calls.</Text>}
          {byExt.map((e, i) => (
            <Pressable key={e.ext} onPress={() => setExt(e.ext)} style={({ pressed }) => [ui.row, i > 0 && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
              <Text style={s.ext}>{e.ext}</Text>
              <View style={{ flex: 1 }}>
                <Text style={ui.title} numberOfLines={1}>{e.name}</Text>
                <Text style={ui.subtitle}>{departmentLabel(e.department)} · {talkTime(e.talkSeconds)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.num}>{e.calls} calls</Text>
                {e.missed > 0 && <Text style={[ui.subtitle, { color: '#B91C1C' }]}>{e.missed} missed</Text>}
              </View>
            </Pressable>
          ))}
        </Card>
      </View>

      <View style={s.section}>
        <SectionHeader title={`Calls · ${list.length}`} />
        <SearchField value={query} onChangeText={setQuery} maxLength={LIMITS.search} placeholder="Search contact, number, note" accessibilityLabel="Search call records" />
        <ChipRow options={CALL_DIRECTIONS} value={direction} onChange={setDirection} />
        <ChipRow options={VIEWS} value={view} onChange={setView} />
        <Card>
          {list.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>No calls in this period.</Text>}
          {list.slice(0, shown).map((c, i) => <Row key={c.id} call={c} first={i === 0} onPress={() => setOpen(c.id)} />)}
          {list.length > shown && (
            <Pressable onPress={() => setShown(shown + PAGE)} style={[ui.row, ui.rowDivider, { justifyContent: 'center' }]}>
              <Text style={ui.link}>Show more ({list.length - shown} left)</Text>
            </Pressable>
          )}
        </Card>
      </View>
      {openCall && <CallRecordSheet call={openCall} onClose={() => setOpen(null)} />}
    </ScrollView>
  )
}

function Row({ call: c, first, onPress }: { call: CallLogEntry; first: boolean; onPress: () => void }) {
  const missed = c.direction === 'Missed'
  const icon = c.direction === 'Outgoing' ? 'phone-outgoing' : c.direction === 'Incoming' ? 'phone-incoming' : missed ? 'phone-missed' : 'phone'
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [ui.row, !first && ui.rowDivider, pressed && { backgroundColor: colors.surfaceMuted }]}>
      <View style={[s.icon, { backgroundColor: missed ? '#FEF2F2' : '#EAF8F2' }]}><Feather name={icon} size={14} color={missed ? '#DC2626' : '#0F766E'} /></View>
      <View style={{ flex: 1 }}>
        <Text style={[ui.title, missed && { color: '#B91C1C' }]} numberOfLines={1}>{c.party}{c.company ? ` · ${c.company}` : ''}</Text>
        <Text style={ui.subtitle} numberOfLines={1}>Ext {c.ext} {c.staffName} · {shortDate(c.date).replace(/ \d{4}$/, '')} {c.time}</Text>
        {(c.flagged || c.tags.length > 0) && (
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
            {c.flagged && <Pill label="Flagged" tone="red" />}
            {c.tags.map((t) => <Pill key={t} label={t} tone="lavender" />)}
          </View>
        )}
      </View>
      <Text style={s.num}>{clockDuration(c.duration)}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  section: { marginTop: 18 },
  ext: { width: 36, fontSize: 14, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  num: { fontSize: 13, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  icon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
})
