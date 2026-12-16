import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { Search } from 'lucide-react'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[12px] font-medium text-[#3D3B37]">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props}
      className={`w-full h-10 rounded-xl border border-[#E3E0DA] bg-white px-3 text-[13px] outline-none focus:border-[#4F46E5] ${props.className ?? ''}`} />
  )
}

export function SearchInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex items-center gap-2 h-10 px-3 rounded-xl border border-[#E3E0DA] bg-white text-[13px] focus-within:border-[#4F46E5]">
      <Search size={16} className="text-[#9C9991] shrink-0" />
      <input {...props} className="flex-1 min-w-0 bg-transparent outline-none placeholder:text-[#9C9991]" />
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
