import { useMemo, useState } from 'react'
import { Archive, ArchiveRestore, Check, ChevronDown, Download, Flag, History, Mic, Phone, Printer, Settings2, Trash2 } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { can } from '@shared/permissions'
import {
  CALL_DIRECTIONS, CALL_PERIODS, callLogKpis, callLogPrintHtml, callLogToCsv, clockDuration, csvFileName, departmentLabel,
  filterCallLog, periodRange, rangeLabel, scopeLabel, shortDate, talkTime, totalsByExtension,
  type CallDirectionFilter, type CallLogEntry, type CallLogFilter, type CallPeriod, type Extension,
} from '@shared/call-records'
import { whenLabel } from '@shared/security'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput, Select, TextInput } from '../../components/form'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { Dialog } from '../../components/Dialog'
import { KpiCards } from '../dashboard/KpiCards'
import { useActor } from '../admin/useAdmin'
import { DIRECTION_ICON } from '../calls/icons'
import { CallRecordDialog } from './CallRecordDialog'
import { ExtensionsDialog } from './ExtensionsDialog'
import { DeleteCallsDialog } from './DeleteCallsDialog'
import { downloadText, printHtml } from './printReport'

const VIEWS = ['Live log', 'Archived'] as const
const PAGE = 50

/** HR and managers: every call on every extension, for a period. Export, print and look after the log. */
export function CallRecordsPage() {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const actor = useActor()
  const toast = useToast()
  const [period, setPeriod] = useState<CallPeriod>('This month')
  const [custom, setCustom] = useState({ from: '2026-12-01', to: TODAY })
  const [exts, setExts] = useState<string[]>([])
  const [direction, setDirection] = useState<CallDirectionFilter>('All')
  const [query, setQuery] = useState('')
  const [flaggedOnly, setFlaggedOnly] = useState(false)
  const [view, setView] = useState<(typeof VIEWS)[number]>('Live log')
  const [shown, setShown] = useState(PAGE)
  const [selected, setSelected] = useState<string[]>([])
  const [open, setOpen] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'print' | 'extensions' | 'delete' | 'history' | null>(null)

  const range = periodRange(period, TODAY, custom)
  const filter: CallLogFilter = { ...range, exts, direction, query, flaggedOnly, archived: view === 'Archived' }
  const list = useMemo(() => filterCallLog(state.callLog, filter), [state.callLog, filter.from, filter.to, exts, direction, query, flaggedOnly, view]) // eslint-disable-line react-hooks/exhaustive-deps
  const byExt = totalsByExtension(list, state.extensions)
  const scope = scopeLabel(filter)
  const canDelete = can(user.role, 'calls.delete')
  const pickedHere = selected.filter((id) => list.some((c) => c.id === id))
  const openCall = state.callLog.find((c) => c.id === open)

  function exportCsv() {
    downloadText(callLogToCsv(list), csvFileName(range))
    dispatch({ type: 'callLogExported', what: 'CSV', count: list.length, scope: `${rangeLabel(range)} · ${scope}`, ...actor() })
    toast(`Exported ${list.length} calls`)
  }
  function print(summaryOnly: boolean) {
    const a = actor()
    printHtml(callLogPrintHtml(list, { range, scope, printedBy: user.name, printedAt: a.at, extensions: state.extensions, summaryOnly }))
    dispatch({ type: 'callLogExported', what: 'Print', count: list.length, scope: `${rangeLabel(range)} · ${scope}`, ...a })
    setDialog(null)
  }
  function bulk(kind: 'flag' | 'archive' | 'restore') {
    const ids = pickedHere
    if (kind === 'flag') dispatch({ type: 'callLogFlag', ids, flagged: true, ...actor() })
    else dispatch({ type: 'callLogArchive', ids, archived: kind === 'archive', ...actor() })
    toast(kind === 'flag' ? `Flagged ${ids.length} calls for review` : kind === 'archive' ? `Archived ${ids.length} calls` : `Restored ${ids.length} calls`)
    setSelected([])
  }
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allShown = list.slice(0, shown)
  const allPicked = allShown.length > 0 && allShown.every((c) => selected.includes(c.id))

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Call records" subtitle={`Every call on every extension · ${rangeLabel(range)}`}
        actions={<>
          <Button onClick={() => setDialog('history')}><History size={15} /> Activity</Button>
          <Button onClick={() => setDialog('extensions')}><Settings2 size={15} /> Extensions</Button>
          <Button onClick={() => setDialog('print')} disabled={list.length === 0}><Printer size={15} /> Print</Button>
          <Button variant="primary" onClick={exportCsv} disabled={list.length === 0}><Download size={15} /> Export CSV</Button>
        </>} />

      <Card className="p-3 md:p-4 mb-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chips options={CALL_PERIODS} value={period} onChange={(p) => { setPeriod(p); setShown(PAGE) }} />
            {period === 'Custom' && (
              <div className="flex items-center gap-2">
                <TextInput type="date" aria-label="From" value={custom.from} max={TODAY} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className="h-8! w-38" />
                <span className="text-[12px] text-[#686661]">to</span>
                <TextInput type="date" aria-label="To" value={custom.to} max={TODAY} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className="h-8! w-38" />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExtensionPicker extensions={state.extensions} value={exts} onChange={(v) => { setExts(v); setShown(PAGE) }} />
            <Select aria-label="Direction" value={direction} onChange={(e) => setDirection(e.target.value as CallDirectionFilter)}>
              {CALL_DIRECTIONS.map((d) => <option key={d} value={d}>{d === 'All' ? 'All directions' : d}</option>)}
            </Select>
            <div className="w-full sm:w-72"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} maxLength={LIMITS.search} placeholder="Search contact, number, company, note…" aria-label="Search call records" /></div>
            <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-[#E3E0DA] bg-white text-[13px] cursor-pointer">
              <input type="checkbox" checked={flaggedOnly} onChange={(e) => setFlaggedOnly(e.target.checked)} className="accent-[#141413]" /> Flagged only
            </label>
            <div className="sm:ml-auto"><Chips options={VIEWS} value={view} onChange={(v) => { setView(v); setSelected([]) }} /></div>
          </div>
        </div>
      </Card>

      <KpiCards kpis={callLogKpis(list, range)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4 items-start">
        <Card className="xl:col-span-2 min-w-0">
          <CardHeader title={<>Calls <span className="text-[#8A877F] font-normal">· {list.length}</span></>} icon={<Phone size={15} className="text-[#1D4ED8]" />}
            action={pickedHere.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] text-[#686661] mr-1">{pickedHere.length} selected</span>
                {view === 'Live log' ? <>
                  <Button className="h-8!" onClick={() => bulk('flag')}><Flag size={14} /> Flag</Button>
                  <Button className="h-8!" onClick={() => bulk('archive')}><Archive size={14} /> Archive</Button>
                </> : <>
                  <Button className="h-8!" onClick={() => bulk('restore')}><ArchiveRestore size={14} /> Restore</Button>
                  {canDelete && <Button className="h-8! text-[#B91C1C]!" onClick={() => setDialog('delete')}><Trash2 size={14} /> Delete</Button>}
                </>}
              </div>
            )} />
          {view === 'Archived' && <p className="px-5 -mt-1 pb-3 text-[12px] text-[#686661]">Archived calls are left out of reports and exports. {canDelete ? 'Managers can delete archived calls for good.' : 'Only a manager can delete them for good.'}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] text-[#8A877F] border-y border-[#F3F1ED]">
                  <th className="pl-5 py-2 w-8"><input type="checkbox" aria-label="Select all shown" checked={allPicked} onChange={() => setSelected(allPicked ? [] : allShown.map((c) => c.id))} className="accent-[#141413]" /></th>
                  <th className="font-medium py-2">When</th>
                  <th className="font-medium py-2">Ext</th>
                  <th className="font-medium py-2">Contact</th>
                  <th className="font-medium py-2 pr-3 hidden lg:table-cell">Number</th>
                  <th className="font-medium py-2 text-right">Duration</th>
                  <th className="font-medium py-2 pl-5 pr-5 hidden md:table-cell">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1ED]">
                {list.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[#686661]">No calls in this period.</td></tr>}
                {allShown.map((c) => <Row key={c.id} call={c} picked={selected.includes(c.id)} onPick={() => toggle(c.id)} onOpen={() => setOpen(c.id)} />)}
              </tbody>
            </table>
          </div>
          {list.length > shown && (
            <div className="p-3 text-center border-t border-[#F3F1ED]">
              <Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more of {list.length - shown}</Button>
            </div>
          )}
        </Card>

        <Card className="min-w-0">
          <CardHeader title="By extension" icon={<Settings2 size={15} className="text-[#0F766E]" />}
            action={exts.length > 0 && <button type="button" onClick={() => setExts([])} className="text-[12.5px] font-semibold text-[#1D4ED8]">All extensions</button>} />
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11.5px] text-[#8A877F] border-y border-[#F3F1ED]">
                <th className="font-medium pl-5 py-2">Ext</th><th className="font-medium py-2">Person</th>
                <th className="font-medium py-2 text-right">Calls</th><th className="font-medium py-2 text-right">Missed</th><th className="font-medium py-2 pr-5 text-right">Talk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F1ED]">
              {byExt.length === 0 && <tr><td colSpan={5} className="px-5 py-6 text-center text-[#686661]">No calls.</td></tr>}
              {byExt.map((e) => (
                <tr key={e.ext} className="hover:bg-[#FBFAF8] cursor-pointer" onClick={() => setExts([e.ext])} title={`Show only extension ${e.ext}`}>
                  <td className="pl-5 py-2 font-semibold tabular-nums">{e.ext}</td>
                  <td className="py-2"><div className="font-medium truncate max-w-40">{e.name}</div><div className="text-[11.5px] text-[#8A877F]">{departmentLabel(e.department)}{e.active ? '' : ' · inactive'}</div></td>
                  <td className="py-2 text-right tabular-nums">{e.calls}</td>
                  <td className={`py-2 text-right tabular-nums ${e.missed ? 'text-[#B91C1C]' : ''}`}>{e.missed}</td>
                  <td className="py-2 pr-5 text-right tabular-nums whitespace-nowrap">{talkTime(e.talkSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {openCall && <CallRecordDialog call={openCall} onClose={() => setOpen(null)} />}
      {dialog === 'extensions' && <ExtensionsDialog onClose={() => setDialog(null)} />}
      {dialog === 'delete' && <DeleteCallsDialog ids={pickedHere} onClose={() => setDialog(null)} onDone={() => { setSelected([]); setDialog(null) }} />}
      {dialog === 'print' && (
        <Dialog title="Print call records" onClose={() => setDialog(null)}
          footer={<><Button onClick={() => print(true)}>Totals only</Button><Button variant="primary" onClick={() => print(false)}><Printer size={15} /> Totals and every call</Button></>}>
          <p className="text-[13px] text-[#3D3B37]">{rangeLabel(range)} · {scope}</p>
          <p className="text-[13px] text-[#686661] mt-2">{list.length} calls, {byExt.length} extensions. Prints on A4 landscape. To save a PDF, choose <b>Save as PDF</b> or <b>Microsoft Print to PDF</b> as the printer.</p>
          <p className="text-[12px] text-[#8A877F] mt-3">The printout holds personal information. It is noted in the activity log.</p>
        </Dialog>
      )}
      {dialog === 'history' && (
        <Dialog title="Call records activity" onClose={() => setDialog(null)}>
          <p className="text-[12.5px] text-[#686661] mb-3">Exports, prints, notes, archives and deletes on the call records, newest first.</p>
          {state.callLogHistory.length === 0 ? <p className="text-[13px] text-[#686661] py-4 text-center">Nothing yet this session.</p> : (
            <ul className="divide-y divide-[#F3F1ED]">
              {state.callLogHistory.map((h) => (
                <li key={h.id} className="py-2.5 text-[13px]">
                  <div><b>{h.by}</b> · {h.action}</div>
                  <div className="text-[12px] text-[#686661]">{h.detail} · {whenLabel(h.at, TODAY)}</div>
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      )}
    </div>
  )
}

function Row({ call: c, picked, onPick, onOpen }: { call: CallLogEntry; picked: boolean; onPick: () => void; onOpen: () => void }) {
  const Icon = c.direction === 'Internal' ? Phone : DIRECTION_ICON[c.direction]
  const missed = c.direction === 'Missed'
  return (
    <tr className={`hover:bg-[#FBFAF8] cursor-pointer ${picked ? 'bg-[#F7F6FF]' : ''}`} onClick={onOpen}>
      <td className="pl-5 py-2.5" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select call with ${c.party}`} checked={picked} onChange={onPick} className="accent-[#141413]" /></td>
      <td className="py-2.5 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <span className={`w-7 h-7 grid place-items-center rounded-full shrink-0 ${missed ? 'bg-[#FEF2F2] text-[#DC2626]' : c.direction === 'Internal' ? 'bg-[#F1EFEB] text-[#57554F]' : 'bg-[#EAF8F2] text-[#0F766E]'}`}><Icon size={13} /></span>
          <div><div className="tabular-nums">{shortDate(c.date).replace(/ \d{4}$/, '')} · {c.time}</div><div className="text-[11.5px] text-[#8A877F]">{c.direction}</div></div>
        </div>
      </td>
      <td className="py-2.5"><div className="font-semibold tabular-nums">{c.ext}</div><div className="text-[11.5px] text-[#8A877F] truncate max-w-28">{c.staffName}</div></td>
      <td className="py-2.5 min-w-0">
        <div className={`font-medium truncate max-w-56 ${missed ? 'text-[#B91C1C]' : ''}`}>{c.party}</div>
        <div className="flex items-center gap-1 flex-wrap mt-0.5">
          {c.company && <span className="text-[11.5px] text-[#686661] truncate max-w-48">{c.company}</span>}
          {c.flagged && <Pill tone="red"><Flag size={9} className="mr-0.5" />Flagged</Pill>}
          {c.tags.map((t) => <Pill key={t} tone={t === 'Complaint' || t === 'Dispute' ? 'amber' : 'lavender'}>{t}</Pill>)}
          {c.note && <Pill tone="neutral">Note</Pill>}
        </div>
      </td>
      <td className="py-2.5 pr-3 hidden lg:table-cell text-[#686661] whitespace-nowrap tabular-nums">{c.number}</td>
      <td className="py-2.5 text-right whitespace-nowrap tabular-nums">
        <div className="flex items-center justify-end gap-1">{c.recorded && <Mic size={11} className="text-[#1D4ED8]" aria-label="Recorded" />}{clockDuration(c.duration)}</div>
      </td>
      <td className="py-2.5 pl-5 pr-5 hidden md:table-cell text-[#686661] truncate max-w-44">{c.outcome ?? ''}</td>
    </tr>
  )
}

/** Pick one or more extensions, grouped by department. */
function ExtensionPicker({ extensions, value, onChange }: { extensions: Extension[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false)
  const label = value.length === 0 ? 'All extensions' : value.length === 1 ? `Ext ${value[0]} · ${extensions.find((e) => e.ext === value[0])?.name ?? ''}` : `${value.length} extensions`
  const depts = [...new Set(extensions.map((e) => e.department))]
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="h-10 px-3 rounded-xl border border-[#E3E0DA] bg-white text-[13px] font-medium inline-flex items-center gap-2 max-w-64">
        <span className="truncate">{label}</span><ChevronDown size={14} className="text-[#8A877F] shrink-0" />
      </button>
      {open && <>
        <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
        <div className="absolute z-40 mt-1 w-72 max-h-96 overflow-y-auto bg-white border border-[#ECEAE6] rounded-xl shadow-lg p-1.5">
          <button type="button" onClick={() => onChange([])} className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] hover:bg-[#F7F6F3]">
            All extensions {value.length === 0 && <Check size={14} />}
          </button>
          {depts.map((d) => (
            <div key={d}>
              <div className="px-2.5 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#8A877F]">{departmentLabel(d)}</div>
              {extensions.filter((e) => e.department === d).map((e) => (
                <label key={e.ext} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] hover:bg-[#F7F6F3] cursor-pointer">
                  <input type="checkbox" checked={value.includes(e.ext)} className="accent-[#141413]"
                    onChange={() => onChange(value.includes(e.ext) ? value.filter((x) => x !== e.ext) : [...value, e.ext].sort())} />
                  <span className="font-semibold tabular-nums w-8">{e.ext}</span>
                  <span className={`truncate ${e.active ? '' : 'text-[#8A877F]'}`}>{e.name}{e.label ? ` · ${e.label}` : ''}</span>
                </label>
              ))}
            </div>
          ))}
        </div>
      </>}
    </div>
  )
}
