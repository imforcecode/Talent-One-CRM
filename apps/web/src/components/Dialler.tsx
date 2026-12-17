import { useMemo, useState } from 'react'
import { Delete, Phone, PhoneIncoming, X } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { KEYPAD, cleanNumber, formatNumber, sampleIncoming, searchPhoneBook } from '@shared/dialler'
import { phoneBookFor } from '@shared/recruitment'
import { relativeDay } from '@shared/recruitment'
import { useRecruitment } from '../state/recruitment'
import { useDial } from '../calls/useDial'
import { openCallWindow } from '../calls/callBus'
import { LIMITS } from '@shared/limits'

/** On-screen keypad. Calls open in their own window, so the CRM stays usable. */
export function Dialler({ onClose }: { onClose: () => void }) {
  const { state } = useRecruitment()
  const dial = useDial()
  const [text, setText] = useState('')
  const book = useMemo(() => phoneBookFor(state), [state])
  const matches = searchPhoneBook(text, book)
  const number = cleanNumber(text)
  const canCall = number.replace(/\D/g, '').length >= 3
  const recent = [...state.calls].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)).slice(0, 3)

  function call(n: string, name = '') {
    void dial(n, name || matches.find((m) => cleanNumber(m.number) === cleanNumber(n))?.name || '')
    onClose()
  }

  return (
    <div role="dialog" aria-label="Dialler" className="w-80 bg-white rounded-2xl border border-[#ECEAE6] shadow-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[14px] font-semibold">Dialler</h2>
        <button type="button" onClick={onClose} aria-label="Close dialler" className="w-7 h-7 grid place-items-center rounded-lg text-[#686661] hover:bg-[#F1EFEB]"><X size={15} /></button>
      </div>
      <div className="flex items-center gap-1 border-b border-[#ECEAE6] pb-2">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={LIMITS.name} autoFocus aria-label="Number or name"
          onKeyDown={(e) => { if (e.key === 'Enter' && canCall) call(number) }}
          placeholder="Number or name" className="flex-1 min-w-0 h-10 text-[20px] font-semibold tracking-wide outline-none text-center placeholder:text-[15px] placeholder:font-normal placeholder:text-[#9C9991]" />
        {text && <button type="button" aria-label="Delete" onClick={() => setText(text.slice(0, -1))} className="w-9 h-9 grid place-items-center rounded-lg text-[#686661] hover:bg-[#F1EFEB]"><Delete size={18} /></button>}
      </div>

      {matches.length > 0 ? (
        <ul className="py-1">
          {matches.map((m) => (
            <li key={m.number}>
              <button type="button" onClick={() => call(m.number, m.name)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#FBFAF8]">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{m.name}</div>
                  <div className="text-[11.5px] text-[#8A877F] truncate">{formatNumber(m.number)} · {m.detail}</div>
                </div>
                <Phone size={14} className="text-[#15803D]" />
              </button>
            </li>
          ))}
        </ul>
      ) : !text && (
        <ul className="py-1">
          {recent.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => call(c.number, c.contact)} disabled={!c.number}
                className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[#FBFAF8]">
                <div className="flex-1 min-w-0">
                  <div className={`text-[13px] font-medium truncate ${c.direction === 'Missed' ? 'text-[#B91C1C]' : ''}`}>{c.contact.split(' · ')[0]}</div>
                  <div className="text-[11.5px] text-[#8A877F]">{c.direction} · {relativeDay(c.date, TODAY)} {c.time}</div>
                </div>
                <Phone size={14} className="text-[#15803D]" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-3 gap-2 mt-2">
        {KEYPAD.map((k) => (
          <button key={k.key} type="button" onClick={() => setText((t) => t + k.key)} aria-label={k.key}
            className="h-13 rounded-xl bg-[#F6F5F2] hover:bg-[#ECEAE6] active:bg-[#E3E0DA] flex flex-col items-center justify-center">
            <span className="text-[19px] font-semibold leading-none">{k.key}</span>
            <span className="text-[9px] tracking-widest text-[#8A877F] h-3">{k.letters}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={() => call(number)} disabled={!canCall} aria-label="Call"
        className="mt-3 w-full h-11 rounded-xl bg-[#15803D] text-white font-semibold text-[14px] flex items-center justify-center gap-2 disabled:opacity-40">
        <Phone size={16} /> Call
      </button>
      <button type="button" onClick={() => { void openCallWindow(sampleIncoming()); onClose() }}
        className="mt-2 w-full text-[12px] text-[#686661] hover:text-[#141413] flex items-center justify-center gap-1.5 py-1">
        <PhoneIncoming size={13} /> Test an incoming call
      </button>
    </div>
  )
}
