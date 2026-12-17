import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Circle, Grid3x3, Mic, MicOff, Pause, Phone, PhoneOff, Play } from 'lucide-react'
import { AUTO_RECORD, KEYPAD, RECORDING_NOTICE, findContact, formatNumber, parseCallQuery, phoneBookForRole, type CallResult } from '@shared/dialler'
import { useUser } from '../auth/session'
import { clock } from '@shared/recruitment'
import { closeThisWindow, publishResult } from '../calls/callBus'
import { nowStamp } from '../lib/id'
import { LIMITS } from '@shared/limits'

type Phase = 'ringing' | 'dialling' | 'connected' | 'ended'

/**
 * The call itself, in its own window: the recruiter keeps using the CRM in the
 * main window while this one stays on top. Audio comes from the phone system
 * once it's connected; for now the call is simulated.
 */
export function CallWindow() {
  const setup = useMemo(() => parseCallQuery(window.location.search), [])
  const role = useUser().role
  const contact = useMemo(() => (setup ? findContact(setup.number, phoneBookForRole(role)) : undefined), [setup, role])
  const [phase, setPhase] = useState<Phase>(setup?.direction === 'Incoming' ? 'ringing' : 'dialling')
  const [seconds, setSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [held, setHeld] = useState(false)
  const [recording, setRecording] = useState(AUTO_RECORD)
  const [keypad, setKeypad] = useState(false)
  const [tones, setTones] = useState('')
  const [notes, setNotes] = useState('')
  const sent = useRef(false)
  const latest = useRef({ seconds, notes, recording, phase })
  useEffect(() => { latest.current = { seconds, notes, recording, phase } })

  const name = setup?.name || contact?.name || (setup ? formatNumber(setup.number) : '')
  useEffect(() => { document.title = `${setup?.direction === 'Incoming' ? 'Incoming call' : 'Call'} · ${name}` }, [setup, name])

  // An outgoing call connects after a short ring.
  useEffect(() => {
    if (phase !== 'dialling') return
    const t = window.setTimeout(() => setPhase('connected'), 2500)
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'connected') return
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [phase])

  // Closing the window mid-call still logs the call.
  useEffect(() => {
    const onHide = () => finish(true)
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  })

  function finish(fromClose = false) {
    if (!setup || sent.current) return
    sent.current = true
    const l = latest.current
    const result: CallResult = {
      setup, answered: l.phase === 'connected', duration: l.seconds, notes: l.notes, recorded: l.recording, at: nowStamp(),
    }
    void publishResult(result)
    if (!fromClose) setPhase('ended')
  }

  if (!setup) return <div className="h-dvh grid place-items-center text-[13px] text-[#686661]">This call link is not valid.</div>

  const status = phase === 'ringing' ? 'Incoming call' : phase === 'dialling' ? 'Calling…' : phase === 'ended' ? `Call ended · ${clock(seconds)}` : held ? `On hold · ${clock(seconds)}` : clock(seconds)
  const initials = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '#'

  return (
    <div className="h-dvh flex flex-col bg-[#141413] text-white select-none">
      <div className="flex-1 flex flex-col items-center pt-10 px-6">
        <div className={`w-24 h-24 rounded-full bg-[#2A2A28] grid place-items-center text-[30px] font-semibold ${phase === 'ringing' || phase === 'dialling' ? 'animate-pulse' : ''}`}>{initials}</div>
        <h1 className="mt-4 text-[22px] font-semibold text-center leading-tight">{name.split(' · ')[0]}</h1>
        <p className="text-[13px] text-white/60 text-center">{name.split(' · ')[1] ?? contact?.detail ?? ''}</p>
        {name !== formatNumber(setup.number) && <p className="text-[13px] text-white/60">{formatNumber(setup.number)}</p>}
        <p className="mt-3 text-[15px] font-medium tabular-nums" role="status">{status}</p>
        {phase === 'connected' && (recording
          ? <p className="mt-1 text-[11.5px] text-[#F87171] flex items-center gap-1"><Circle size={8} fill="currentColor" /> Recording to CRM storage</p>
          : <p className="mt-1 text-[11.5px] text-white/50">Recording stopped</p>)}
        {phase === 'connected' && recording && seconds < 6 && <p className="mt-1 text-[11px] text-white/45 text-center max-w-64">{RECORDING_NOTICE}</p>}
        {tones && <p className="mt-1 text-[12px] text-white/50 tracking-widest">{tones}</p>}

        {phase === 'connected' && (keypad ? (
          <div className="grid grid-cols-3 gap-2 mt-6 w-full max-w-64">
            {KEYPAD.map((k) => (
              <button key={k.key} type="button" onClick={() => setTones((t) => (t + k.key).slice(-16))}
                className="h-12 rounded-full bg-white/10 hover:bg-white/20 text-[18px] font-semibold">{k.key}</button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3 mt-8">
            <Control label={muted ? 'Unmute' : 'Mute'} on={muted} onClick={() => setMuted(!muted)}>{muted ? <MicOff size={20} /> : <Mic size={20} />}</Control>
            <Control label={held ? 'Resume' : 'Hold'} on={held} onClick={() => setHeld(!held)}>{held ? <Play size={20} /> : <Pause size={20} />}</Control>
            <Control label="Keypad" onClick={() => setKeypad(true)}><Grid3x3 size={20} /></Control>
            <Control label={recording ? 'Stop rec' : 'Resume rec'} on={recording} onClick={() => setRecording(!recording)}><Circle size={18} fill={recording ? 'currentColor' : 'none'} /></Control>
          </div>
        ))}
        {phase === 'connected' && keypad && <button type="button" onClick={() => setKeypad(false)} className="mt-3 text-[12.5px] text-white/70">Hide keypad</button>}

        {(phase === 'connected' || phase === 'ended') && (
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={LIMITS.note} disabled={phase === 'ended'} aria-label="Call notes"
            placeholder="Notes for the call log" rows={3}
            className="mt-6 w-full rounded-xl bg-white/10 placeholder:text-white/40 p-3 text-[13px] outline-none focus:bg-white/15 resize-none" />
        )}
      </div>

      <div className="p-6 flex justify-center gap-10">
        {phase === 'ringing' && <>
          <RoundButton label="Decline" color="bg-[#DC2626]" onClick={() => finish()}><PhoneOff size={24} /></RoundButton>
          <RoundButton label="Answer" color="bg-[#16A34A]" onClick={() => setPhase('connected')}><Phone size={24} /></RoundButton>
        </>}
        {(phase === 'dialling' || phase === 'connected') && <RoundButton label="End call" color="bg-[#DC2626]" onClick={() => finish()}><PhoneOff size={24} /></RoundButton>}
        {phase === 'ended' && (
          <div className="text-center space-y-3">
            <p className="text-[12.5px] text-white/60">Saved to Calls in the CRM.</p>
            <button type="button" onClick={() => void closeThisWindow()} className="h-11 px-6 rounded-xl bg-white text-[#141413] font-semibold text-[14px]">Close window</button>
          </div>
        )}
      </div>
    </div>
  )
}

function Control({ label, on, onClick, children }: { label: string; on?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className="flex flex-col items-center gap-1.5">
      <span className={`w-14 h-14 rounded-full grid place-items-center ${on ? 'bg-white text-[#141413]' : 'bg-white/10 hover:bg-white/20'}`}>{children}</span>
      <span className="text-[11px] text-white/70">{label}</span>
    </button>
  )
}

function RoundButton({ label, color, onClick, children }: { label: string; color: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1.5" aria-label={label}>
      <span className={`w-16 h-16 rounded-full grid place-items-center ${color}`}>{children}</span>
      <span className="text-[12px] text-white/80">{label}</span>
    </button>
  )
}
