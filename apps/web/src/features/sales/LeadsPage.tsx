import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Download, Flame, LayoutGrid, Plus, Rows3, Upload } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import {
  LEAD_STAGES, OPEN_STAGES, filterLeads, leadViewsFor, leadsToCsv, pipelineSummary, randCompact, type LeadView,
} from '@shared/sales'
import { rand } from '@shared/insights'
import { can } from '@shared/permissions'
import { scoutReport } from '@shared/scout-report'
import type { Lead, LeadStage } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { SearchInput } from '../../components/form'
import { Button, Card } from '../../components/ui'
import { CompanyTile, HotBadge, NextStep, OwnerAvatar, StagePill } from './bits'
import { NewLeadDialog } from './NewLeadDialog'
import { ImportLeadsDialog } from './ImportLeadsDialog'
import { newId, nowStamp } from '../../lib/id'

type Layout = 'table' | 'board'

export function LeadsPage() {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const views = leadViewsFor(user.role)
  const view: LeadView = views.find((v) => v === params.get('view')) ?? views[0]!
  const canEdit = can(user.role, 'leads.edit')
  const [query, setQuery] = useState('')
  const [layout, setLayout] = useState<Layout>('table')
  const [importing, setImporting] = useState(false)
  const canAdd = can(user.role, 'leads.add')
  const adding = canAdd && params.get('add') === '1'

  const list = filterLeads(state.leads, { view, query, me: state.userId, meName: user.name, today: TODAY })
  const s = pipelineSummary(state, state.userId, TODAY)

  const setView = (v: LeadView) => setParams(v === views[0] ? {} : { view: v })

  function exportCsv() {
    const blob = new Blob([leadsToCsv(list)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `leads-${view.toLowerCase().replace(/\s+/g, '-')}-${TODAY}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast(`Exported ${list.length} ${list.length === 1 ? 'lead' : 'leads'}`)
  }

  function move(lead: Lead, stage: LeadStage) {
    if (lead.stage === stage) return
    dispatch({ type: 'moveLead', leadId: lead.id, stage, at: nowStamp(), byName: user.name, clientId: newId('cl'), taskId: newId('t') })
    toast(stage === 'won' ? `${lead.company} won. Added to Clients, with a hand-over task for Recruitment` : `${lead.company} moved to ${LEAD_STAGES.find((x) => x.id === stage)!.label}`)
  }

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Leads" subtitle={canEdit ? `${s.openCount} open · ${randCompact(s.weighted)} weighted pipeline this quarter` : 'Companies you handed to Sales, and how they are doing. Sales owns them now.'}
        actions={<>
          {canAdd && <Button onClick={() => setImporting(true)}><Upload size={15} /> Import</Button>}
          <Button onClick={exportCsv} disabled={list.length === 0}><Download size={15} /> Export</Button>
          {canAdd && <Button variant="primary" onClick={() => setParams({ ...Object.fromEntries(params), add: '1' })}><Plus size={15} /> New lead</Button>}
        </>} />

      {canEdit ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <Stat label="Open pipeline" value={randCompact(s.openValue)} note={`${s.openCount} leads`} />
          <Stat label="Weighted forecast" value={randCompact(s.weighted)} note="Value × stage likelihood" />
          <Stat label="Won this month" value={randCompact(s.wonValue)} note={`${s.wonCount} ${s.wonCount === 1 ? 'client' : 'clients'}`} />
          <Stat label="Avg. days to close" value={String(s.avgDays)} note="Won leads, this year" />
        </div>
      ) : <HandoffStats />}

      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 px-4 py-3 border-b border-[#ECEAE6]">
          <div className="flex gap-1 overflow-x-auto" role="tablist">
            {views.map((v) => (
              <button key={v} type="button" role="tab" aria-selected={v === view} onClick={() => setView(v)}
                className={`h-8 px-3 rounded-lg text-[13px] whitespace-nowrap ${v === view ? 'bg-[#141413] text-white font-semibold' : 'text-[#57554F] hover:bg-[#F5F4F1]'}`}>
                {v}
              </button>
            ))}
          </div>
          <div className="flex gap-2 lg:ml-auto">
            <div className="flex-1 lg:w-64"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Company, contact, sector…" aria-label="Search leads" /></div>
            <div className="inline-flex rounded-xl border border-[#E3E0DA] p-0.5 bg-[#FBFAF8]">
              <LayoutButton on={layout === 'table'} onClick={() => setLayout('table')} label="Table"><Rows3 size={15} /></LayoutButton>
              <LayoutButton on={layout === 'board'} onClick={() => setLayout('board')} label="Board"><LayoutGrid size={15} /></LayoutButton>
            </div>
          </div>
        </div>

        {list.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13px] text-[#686661]">No leads here.</p>
        ) : layout === 'table' ? (
          <LeadTable leads={list} onOpen={(l) => navigate(`/leads/${l.id}`)} />
        ) : (
          <LeadBoard leads={list} onMove={canEdit ? move : undefined} closed={view === 'Won' || view === 'Lost'} />
        )}
      </Card>

      {adding && <NewLeadDialog onClose={() => setParams(view === views[0] ? {} : { view })} onAdded={(id) => navigate(`/leads/${id}`)} />}
      {importing && <ImportLeadsDialog onClose={() => setImporting(false)} />}
    </div>
  )
}

function HandoffStats() {
  const { state } = useRecruitment()
  const r = scoutReport(state)
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <Stat label="Handed to Sales" value={String(r.handoffs.length)} note="Leads that came from HR" />
      <Stat label="Still open" value={randCompact(r.openValue)} note={`${r.openCount} with Sales`} />
      <Stat label="Became clients" value={String(r.totals.won)} note={`${randCompact(r.feesWon)} in fees, last 8 weeks`} />
      <Stat label="Hand rate" value={`${r.handRate}%`} note="Of posts the scout found" />
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card className="p-4">
      <div className="text-[12px] text-[#686661]">{label}</div>
      <div className="text-[22px] font-bold tracking-tight tabular-nums mt-1">{value}</div>
      <div className="text-[12px] text-[#8A877F]">{note}</div>
    </Card>
  )
}

function LayoutButton({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={label} title={label}
      className={`w-8 h-8 grid place-items-center rounded-lg ${on ? 'bg-white shadow-sm text-[#141413]' : 'text-[#8A877F]'}`}>
      {children}
    </button>
  )
}

function LeadTable({ leads, onOpen }: { leads: Lead[]; onOpen: (l: Lead) => void }) {
  return (
    <>
      <table className="hidden md:table w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11.5px] text-[#8A877F] border-b border-[#ECEAE6]">
            <th className="font-medium px-5 py-2.5">Company</th>
            <th className="font-medium">Stage</th>
            <th className="font-medium text-right pr-6">Value</th>
            <th className="font-medium hidden xl:table-cell">Roles</th>
            <th className="font-medium">Next step</th>
            <th className="font-medium pr-5 w-16">Owner</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => (
            <tr key={l.id} onClick={() => onOpen(l)} className="border-b border-[#F3F1ED] last:border-0 hover:bg-[#FBFAF8] cursor-pointer">
              <td className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <CompanyTile name={l.company} />
                  <div className="min-w-0">
                    <Link to={`/leads/${l.id}`} onClick={(e) => e.stopPropagation()} className="font-semibold hover:underline">{l.company}</Link>
                    {l.hot && <span className="ml-2"><HotBadge /></span>}
                    <div className="text-[12px] text-[#8A877F]">{l.sector} · {l.city}</div>
                  </div>
                </div>
              </td>
              <td><StagePill stage={l.stage} /></td>
              <td className="text-right pr-6 font-semibold tabular-nums">{rand(l.value)}</td>
              <td className="hidden xl:table-cell text-[#57554F]">{l.roles}</td>
              <td className="py-3"><NextStep lead={l} /></td>
              <td className="pr-5"><OwnerAvatar ownerId={l.ownerId} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="md:hidden divide-y divide-[#F3F1ED]">
        {leads.map((l) => (
          <li key={l.id}>
            <Link to={`/leads/${l.id}`} className="flex items-start gap-3 px-4 py-3">
              <CompanyTile name={l.company} size={36} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><span className="font-semibold text-[13.5px] truncate">{l.company}</span>{l.hot && <Flame size={13} className="text-[#C2410C] shrink-0" />}</div>
                <div className="text-[12px] text-[#8A877F] mb-1">{rand(l.value)} · {l.roles}</div>
                <NextStep lead={l} />
              </div>
              <StagePill stage={l.stage} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Columns per stage. Drag a card to move it; the lead page also has a stage picker. */
/** Drag a card to another column to move it. Without onMove (HR), the board is read-only. */
function LeadBoard({ leads, onMove, closed }: { leads: Lead[]; onMove?: (l: Lead, s: LeadStage) => void; closed: boolean }) {
  const [over, setOver] = useState<LeadStage | null>(null)
  const stages = closed ? LEAD_STAGES.filter((s) => leads.some((l) => l.stage === s.id)) : LEAD_STAGES.filter((s) => (OPEN_STAGES as string[]).includes(s.id) || s.id === 'won')
  return (
    <div className="p-4 overflow-x-auto">
      <div className="flex gap-3 min-w-max">
        {stages.map((stage) => {
          const col = leads.filter((l) => l.stage === stage.id)
          const total = col.reduce((n, l) => n + l.value, 0)
          return (
            <div key={stage.id}
              onDragOver={(e) => { if (!onMove) return; e.preventDefault(); setOver(stage.id) }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault(); setOver(null)
                const lead = leads.find((l) => l.id === e.dataTransfer.getData('text/plain'))
                if (lead && onMove) onMove(lead, stage.id)
              }}
              className={`w-64 shrink-0 rounded-2xl p-2.5 ${over === stage.id ? 'bg-[#EEF2FF]' : 'bg-[#F7F6F3]'}`}>
              <div className="flex items-center justify-between px-1.5 pb-2">
                <span className="text-[12.5px] font-semibold">{stage.label} <span className="text-[#8A877F] font-medium">{col.length}</span></span>
                <span className="text-[11.5px] text-[#8A877F] tabular-nums">{randCompact(total)}</span>
              </div>
              <div className="space-y-2 min-h-16">
                {col.map((l) => (
                  <Link key={l.id} to={`/leads/${l.id}`} draggable={!!onMove} onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}
                    className="block bg-white rounded-xl border border-[#ECEAE6] p-3 hover:shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold leading-snug">{l.company}</span>
                      <OwnerAvatar ownerId={l.ownerId} size={22} />
                    </div>
                    <div className="text-[12px] text-[#686661] mt-0.5">{l.roles}</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[12.5px] font-semibold tabular-nums">{rand(l.value)}</span>
                      {l.hot && <HotBadge />}
                    </div>
                    <div className="mt-2 pt-2 border-t border-[#F3F1ED]"><NextStep lead={l} /></div>
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
