import type { ChangeEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { Search } from 'lucide-react'
import { LIMITS, phoneChars } from '@shared/limits'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[12px] font-medium text-[#3D3B37]">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

/** Longest text each kind of field takes, unless the field says otherwise. */
const DEFAULT_MAX: Record<string, number> = { email: LIMITS.email, url: LIMITS.url, tel: LIMITS.phone, number: LIMITS.money, search: LIMITS.search }

/**
 * A text field with safe defaults: a character limit on every field, and
 * number fields that only ever hold digits (plus one decimal point where
 * the field allows fractions). Phone fields keep digits, spaces and a +.
 */
export function TextInput({ type = 'text', onChange, maxLength, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const numeric = type === 'number'
  const decimal = numeric && props.step !== undefined && !Number.isInteger(Number(props.step))
  const max = numeric && props.max !== undefined ? Number(props.max) : undefined
  const handle = (e: ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value
    if (numeric) {
      v = decimal ? v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1') : v.replace(/\D/g, '')
      if (max !== undefined && v !== '' && Number(v) > max) v = String(max)
    } else if (type === 'tel') v = phoneChars(v)
    if (v !== e.target.value) e.target.value = v
    onChange?.(e)
  }
  return (
    <input {...props} type={numeric ? 'text' : type} inputMode={numeric ? (decimal ? 'decimal' : 'numeric') : type === 'tel' ? 'tel' : props.inputMode}
      maxLength={maxLength ?? DEFAULT_MAX[type] ?? 200} onChange={onChange ? handle : undefined}
      className={`w-full h-10 rounded-xl border border-[#E3E0DA] bg-white px-3 text-[13px] outline-none focus:border-[#4F46E5] ${props.className ?? ''}`} />
  )
}

export function SearchInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-[#E3E0DA] bg-white text-[13px] focus-within:border-[#4F46E5]">
      <Search size={16} className="text-[#9C9991] shrink-0" />
      <input maxLength={LIMITS.search} {...props} className="flex-1 min-w-0 bg-transparent outline-none placeholder:text-[#9C9991]" />
    </label>
  )
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props}
      className={`h-10 rounded-xl border border-[#E3E0DA] bg-white px-3 text-[13px] font-medium outline-none focus:border-[#4F46E5] ${props.className ?? ''}`}>
      {children}
    </select>
  )
}

/** Row of toggle chips, e.g. status filters. */
export function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={o === value}
          className={`h-8 px-3 rounded-lg text-[12.5px] whitespace-nowrap ${o === value ? 'bg-[#141413] text-white font-semibold' : 'bg-white border border-[#E3E0DA] text-[#57554F] hover:bg-[#FBFAF8]'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}
