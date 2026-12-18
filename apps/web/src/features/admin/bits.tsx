import { Activity, Code, KeyRound, Lock, LogIn, Shield, type LucideIcon } from 'lucide-react'
import { SEVERITY_LABEL, SEVERITY_TONE, type AgentIcon, type Severity } from '@shared/security'
import { Pill } from '../../components/ui'

export const AGENT_ICONS: Record<AgentIcon, LucideIcon> = { 'log-in': LogIn, key: KeyRound, shield: Shield, code: Code, lock: Lock, activity: Activity }

export function SeverityPill({ s }: { s: Severity }) {
  return <Pill tone={SEVERITY_TONE[s]}>{SEVERITY_LABEL[s]}</Pill>
}

const DOT: Record<Severity, string> = { critical: '#DC2626', high: '#EA580C', medium: '#2563EB', low: '#A8A29E' }
export function SeverityDot({ s }: { s: Severity }) {
  return <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: DOT[s] }} aria-hidden />
}

/** Live, pulsing dot for the control room header. */
export function LiveDot({ tone }: { tone: 'red' | 'amber' | 'green' }) {
  const c = tone === 'red' ? '#DC2626' : tone === 'amber' ? '#EA580C' : '#10B981'
  return (
    <span className="relative inline-flex w-2.5 h-2.5" aria-hidden>
      <span className="absolute inset-0 rounded-full animate-ping opacity-60" style={{ background: c }} />
      <span className="relative w-2.5 h-2.5 rounded-full" style={{ background: c }} />
    </span>
  )
}
