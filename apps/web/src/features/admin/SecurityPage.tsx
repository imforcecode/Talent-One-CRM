import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { GitBranch, Globe, Database, Pencil, Sparkles } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { SECURITY_AGENTS } from '@shared/security-data'
import { ALERT_STATUS_LABEL, ALERT_VIEWS, agentStatus, filterAlerts, threatLevel, watchSourceError, whenLabel, type AlertStatus, type AlertView, type WatchSource } from '@shared/security'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Chips, Select, TextInput } from '../../components/form'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { AGENT_ICONS, LiveDot, SeverityDot, SeverityPill } from './bits'
import { useActor } from './useAdmin'

/** The security side of the control room: AI agents, their alerts, and what they watch. */
export function SecurityPage() {
  const { state, dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<AlertView>('Needs attention')
  const [agent, setAgent] = useState('')
  const list = filterAlerts(state.alerts, view, agent || undefined)
  const selectedId = params.get('alert') ?? list[0]?.id
  const selected = state.alerts.find((a) => a.id === selectedId)
  const threat = threatLevel(state.alerts)

  const setStatus = (id: string, status: AlertStatus) => {
    dispatch({ type: 'setAlertStatus', id, status, ...actor() })
    toast(`Alert marked ${ALERT_STATUS_LABEL[status].toLowerCase()}`)
  }

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <PageHeader title="Security" subtitle="AI agents watch sign-ins, access, personal data, code, secrets and app health around the clock."
        actions={<span className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-white border border-[#E3E0DA] text-[13px]"><LiveDot tone={threat.tone} /> Threat level <b>{threat.label}</b></span>} />

      <Card>
        <CardHeader title="AI security agents" icon={<Sparkles size={15} className="text-[#4F46E5]" />} />
        <ul className="grid md:grid-cols-2 xl:grid-cols-3 gap-3 px-5 pb-5">
          {SECURITY_AGENTS.map((g) => {
            const Icon = AGENT_ICONS[g.icon]
            const s = agentStatus(state.alerts, g.id)
            const on = !!state.agentsOn[g.id]
            return (
              <li key={g.id} className="rounded-2xl border border-[#ECEAE6] p-4">
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl grid place-items-center bg-[#F3F1ED]"><Icon size={16} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{g.name}</div>
                    <div className="text-[11.5px] text-[#8A877F]">{g.every} · ran {g.lastRun}</div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" role="switch" checked={on} aria-label={`${g.name} ${on ? 'on' : 'off'}`} className="sr-only peer"
                      onChange={() => { dispatch({ type: 'toggleAgent', id: g.id, ...actor() }); toast(`${g.name} turned ${on ? 'off' : 'on'}`) }} />
                    <span className="w-9 h-5 rounded-full bg-[#D6D4CE] peer-checked:bg-[#10B981] relative transition after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4" />
                  </label>
                </div>
                <p className="text-[12.5px] text-[#686661] mt-2.5">{g.watches}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  {!on ? <Pill tone="red">Off: not watching</Pill> : s.worst ? <><SeverityPill s={s.worst} /><span className="text-[12px] text-[#686661]">{s.open} open</span></> : <Pill tone="green">All clear</Pill>}
                  {s.open > 0 && <button type="button" className="ml-auto text-[12px] font-medium text-[#1D4ED8]" onClick={() => { setAgent(g.id); setView('Needs attention') }}>Show alerts</button>}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>

      <div className="grid xl:grid-cols-[1fr_420px] gap-4 items-start">
        <Card>
          <div className="flex flex-wrap items-center gap-2 p-4 border-b border-[#F3F1ED]">
            <Chips options={ALERT_VIEWS} value={view} onChange={setView} />
            <Select value={agent} onChange={(e) => setAgent(e.target.value)} aria-label="Filter by agent" className="ml-auto">
              <option value="">All agents</option>
              {SECURITY_AGENTS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Select>
          </div>
          <ul>
            {list.length === 0 && <li className="px-5 py-8 text-[13px] text-[#686661] text-center">Nothing here.</li>}
            {list.map((a) => (
              <li key={a.id} className="border-t border-[#F3F1ED] first:border-t-0">
                <button type="button" onClick={() => setParams({ alert: a.id })}
                  className={`w-full text-left flex items-start gap-3 px-5 py-3 hover:bg-[#FBFAF8] ${a.id === selectedId ? 'bg-[#F5F8FF]' : ''}`}>
                  <span className="pt-1.5"><SeverityDot s={a.severity} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold">{a.title}</div>
                    <div className="text-[12px] text-[#8A877F]">{SECURITY_AGENTS.find((g) => g.id === a.agentId)?.name} · {a.who} · {whenLabel(a.at, TODAY)}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <SeverityPill s={a.severity} />
                    <span className="text-[11.5px] text-[#686661]">{ALERT_STATUS_LABEL[a.status]}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {selected && (
          <Card className="p-5 xl:sticky xl:top-4">
            <div className="flex items-center gap-2 mb-1"><SeverityPill s={selected.severity} /><span className="text-[12px] text-[#686661]">{ALERT_STATUS_LABEL[selected.status]} · {whenLabel(selected.at, TODAY)}</span></div>
            <h2 className="text-[16px] font-bold">{selected.title}</h2>
            <p className="text-[13px] text-[#3D3B37] mt-2">{selected.detail}</p>
            <div className="mt-4 rounded-xl bg-[#F3EFFF] p-3.5">
              <div className="text-[12px] font-semibold text-[#5B21B6] flex items-center gap-1.5"><Sparkles size={13} /> What the agent thinks</div>
              <p className="text-[13px] mt-1">{selected.summary}</p>
              <div className="text-[12px] font-semibold text-[#5B21B6] mt-3">Suggested next step</div>
              <p className="text-[13px] mt-1">{selected.action}</p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-[12.5px]">
              <div><dt className="text-[#8A877F]">Found by</dt><dd className="font-medium">{SECURITY_AGENTS.find((g) => g.id === selected.agentId)?.name}</dd></div>
              <div><dt className="text-[#8A877F]">Who or what</dt><dd className="font-medium">{selected.who}</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              {selected.status === 'open' && <Button onClick={() => setStatus(selected.id, 'investigating')}>Look into it</Button>}
              {(selected.status === 'open' || selected.status === 'investigating') && <>
                <Button variant="primary" onClick={() => setStatus(selected.id, 'resolved')}>Mark resolved</Button>
                <Button onClick={() => setStatus(selected.id, 'dismissed')}>Dismiss</Button>
              </>}
              {(selected.status === 'resolved' || selected.status === 'dismissed') && <Button onClick={() => setStatus(selected.id, 'open')}>Reopen</Button>}
            </div>
            <p className="mt-3 text-[11.5px] text-[#8A877F]">Every change here is written to the audit log with your name.</p>
          </Card>
        )}
      </div>

      <WatchSources />
    </div>
  )
}

const SOURCE_ICONS = { github: GitBranch, url: Globe, database: Database }

function WatchSources() {
  const { state } = useRecruitment()
  return (
    <Card>
      <CardHeader title="What the agents watch" />
      <p className="px-5 -mt-2 mb-3 text-[12.5px] text-[#686661]">
        Today the agents use the CRM's own checks. When these are connected, they will scan the code repository, the live app and the database directly,
        so we don't depend on outside tools to keep the system safe. Connections are read-only.
      </p>
      <ul className="px-5 pb-5 grid md:grid-cols-2 gap-3">
        {state.watchSources.map((s) => <SourceRow key={s.id} s={s} />)}
      </ul>
    </Card>
  )
}

function SourceRow({ s }: { s: WatchSource }) {
  const { dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(s.value)
  const err = watchSourceError(s, value)
  const Icon = SOURCE_ICONS[s.kind]
  return (
    <li className="rounded-xl border border-[#ECEAE6] p-3.5">
      <div className="flex items-center gap-2.5">
        <Icon size={16} className="text-[#57554F]" />
        <span className="text-[13px] font-semibold flex-1">{s.label}</span>
        <Pill tone={s.connected ? 'green' : 'neutral'}>{s.connected ? 'Connected' : 'Not connected yet'}</Pill>
      </div>
      {editing ? (
        <div className="mt-2.5">
          <div className="flex gap-2">
            <TextInput value={value} onChange={(e) => setValue(e.target.value)} maxLength={s.kind === 'url' ? LIMITS.url : LIMITS.short} placeholder={s.hint} aria-label={s.label} autoFocus />
            <Button variant="primary" disabled={!!err} onClick={() => { dispatch({ type: 'setWatchSource', id: s.id, value, ...actor() }); setEditing(false); toast(`${s.label} saved`) }}>Save</Button>
            <Button onClick={() => { setValue(s.value); setEditing(false) }}>Cancel</Button>
          </div>
          {err && value && <p className="text-[12px] text-[#B91C1C] mt-1.5">{err}</p>}
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-2">
          <code className="text-[12.5px] text-[#3D3B37] truncate flex-1">{s.value}</code>
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1D4ED8]" aria-label={`Edit ${s.label}`}><Pencil size={12} /> Edit</button>
        </div>
      )}
    </li>
  )
}
