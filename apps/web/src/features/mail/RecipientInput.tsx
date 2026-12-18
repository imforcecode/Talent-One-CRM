import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { isEmail, parseRecipients, suggestContacts } from '@shared/mail'
import type { Recipient } from '@shared/types'
import { LIMITS } from '@shared/limits'

/** Address field with chips and suggestions from candidates and past mail. */
export function RecipientInput({ label, value, onChange, contacts, autoFocus }: {
  label: string
  value: Recipient[]
  onChange: (v: Recipient[]) => void
  contacts: Recipient[]
  autoFocus?: boolean
}) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const suggestions = suggestContacts(contacts, text, value)

  function commit(raw = text) {
    const parsed = parseRecipients(raw, contacts).filter((r) => !value.some((v) => v.email.toLowerCase() === r.email.toLowerCase()))
    if (parsed.length) onChange([...value, ...parsed])
    if (parsed.length || !raw.trim()) setText('')
  }

  function pick(r: Recipient) {
    onChange([...value, r])
    setText('')
    setActive(0)
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (suggestions.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : suggestions.length - 1)) % suggestions.length)
    } else if (e.key === 'Enter' || e.key === ',' || e.key === ';' || e.key === 'Tab') {
      if (suggestions.length && !isEmail(text)) { e.preventDefault(); pick(suggestions[active]!) }
      else if (text.trim()) { e.preventDefault(); commit() }
    } else if (e.key === 'Backspace' && !text && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="relative flex items-start gap-2 border-b border-[#ECEAE6] py-1.5">
      <span className="text-[12.5px] text-[#8A877F] w-10 pt-1.5 shrink-0">{label}</span>
      <div className="flex-1 flex flex-wrap items-center gap-1 min-w-0">
        {value.map((r) => (
          <span key={r.email} title={r.email}
            className={`inline-flex items-center gap-1 h-7 pl-2.5 pr-1 rounded-full text-[12.5px] ${isEmail(r.email) ? 'bg-[#EEF2FF] text-[#3730A3]' : 'bg-[#FEF2F2] text-[#B91C1C]'}`}>
            {r.name || r.email}
            <button type="button" aria-label={`Remove ${r.name || r.email}`} onClick={() => onChange(value.filter((x) => x !== r))}
              className="w-5 h-5 grid place-items-center rounded-full hover:bg-white/70"><X size={12} /></button>
          </span>
        ))}
        <input value={text} maxLength={LIMITS.email} autoFocus={autoFocus} aria-label={label}
          onChange={(e) => { setText(e.target.value); setActive(0) }}
          onKeyDown={onKey}
          onBlur={() => window.setTimeout(() => commit(), 120)}
          onPaste={(e) => { const t = e.clipboardData.getData('text'); if (/[,;]/.test(t)) { e.preventDefault(); commit(t) } }}
          className="flex-1 min-w-32 h-8 outline-none text-[13px] bg-transparent" />
      </div>
      {suggestions.length > 0 && (
        <ul role="listbox" className="absolute z-20 left-12 top-full mt-1 w-80 max-w-[calc(100%-3rem)] bg-white border border-[#ECEAE6] rounded-xl shadow-lg py-1">
          {suggestions.map((r, i) => (
            <li key={r.email} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={(e) => { e.preventDefault(); pick(r) }}
                className={`w-full text-left px-3 py-2 ${i === active ? 'bg-[#F5F4FF]' : 'hover:bg-[#FBFAF8]'}`}>
                <div className="text-[13px] font-medium">{r.name || r.email}</div>
                <div className="text-[11.5px] text-[#8A877F]">{r.email}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
