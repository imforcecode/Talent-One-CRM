import { Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { SEVERITY_LABEL, SEVERITY_TONE, type AgentIcon, type Severity } from '@shared/security'
import { Pill } from '../../components/ui'
import { useUser } from '../../auth/session'
import { nowStamp } from '../sales/ids'

export const AGENT_ICONS: Record<AgentIcon, React.ComponentProps<typeof Feather>['name']> = { 'log-in': 'log-in', key: 'key', shield: 'shield', code: 'code', lock: 'lock', activity: 'activity' }
const DOT: Record<Severity, string> = { critical: '#DC2626', high: '#EA580C', medium: '#2563EB', low: '#A8A29E' }

export const SeverityPill = ({ s }: { s: Severity }) => <Pill label={SEVERITY_LABEL[s]} tone={SEVERITY_TONE[s]} />
export const SeverityDot = ({ s }: { s: Severity }) => <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: DOT[s], marginTop: 6 }} />
export const Hint = ({ children }: { children: React.ReactNode }) => <Text style={{ fontSize: 12, color: '#6B6862', lineHeight: 17 }}>{children}</Text>

export function useActor() {
  const u = useUser()
  return () => ({ by: u.role, byName: u.name, byEmail: u.email, at: nowStamp() })
}
