import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { tones, type Tone } from '@shared/theme'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`bg-white border border-[#ECEAE6] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,.03)] ${className}`}>
      {children}
    </section>
  )
}

export function CardHeader({ title, icon, action }: { title: ReactNode; icon?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold">
        {icon}
        {title}
      </h2>
      {action}
    </div>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  const t = tones[tone]
  return (
    <span
      className="inline-flex items-center whitespace-nowrap text-[10.5px] font-medium px-2 py-0.5 rounded-full"
      style={{ background: t.bg, color: t.fg }}
    >
      {children}
    </span>
  )
}

export function Avatar({ initials, color, size = 32 }: { initials: string; color: string; size?: number }) {
  return (
    <span
      className="inline-grid place-items-center rounded-full font-semibold text-white shrink-0"
      style={{ background: color, width: size, height: size, fontSize: Math.round(size * 0.34) }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  const styles = {
    primary: 'bg-[#141413] text-white hover:bg-[#2A2A28]',
    secondary: 'bg-white border border-[#E3E0DA] text-[#141413] hover:bg-[#FBFAF8]',
    ghost: 'text-[#1D4ED8] hover:bg-[#EEF4FF]',
  }[variant]
  return (
    <button
      type="button"
      className={`h-9 px-3.5 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:pointer-events-none ${styles} ${className}`}
      {...props}
    />
  )
}
