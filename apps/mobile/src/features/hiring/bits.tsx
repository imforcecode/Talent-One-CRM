import { Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { STATUS_LABEL, STATUS_TONE } from '@shared/scout'
import { colors } from '@shared/theme'
import type { JobSignal, SignalSource } from '@shared/types'
import { Pill } from '../../components/ui'

const SOURCE_ICON: Record<SignalSource, React.ComponentProps<typeof Feather>['name']> = {
  LinkedIn: 'briefcase', Facebook: 'users', X: 'at-sign', 'Company website': 'globe', 'Job board': 'list', News: 'file-text',
}

export function SourceLine({ s, now }: { s: JobSignal; now?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
      <Feather name={SOURCE_ICON[s.source]} size={11} color={colors.textMuted} />
      <Text style={{ fontSize: 11.5, color: colors.textMuted }} numberOfLines={1}>{s.source}{now ? ` · ${now}` : ''}</Text>
    </View>
  )
}

export function StatusPill({ s }: { s: JobSignal }) {
  return <Pill label={STATUS_LABEL[s.status]} tone={STATUS_TONE[s.status]} />
}
