import { useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { filterAudit, whenLabel } from '@shared/security'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Card, Pill, styles as ui } from '../../components/ui'
import { ChipRow, SearchField } from '../../components/kit'
import { Hint } from './bits'

const LEVELS = ['All', 'Warnings'] as const

export function AuditScreen() {
  const { state } = useRecruitment()
  const [q, setQ] = useState('')
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All')
  const rows = filterAudit(state.audit, q, level)
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Hint>Sign-ins, role changes, exports, blocked pages and admin actions. Nobody can edit or delete this log.</Hint>
      <SearchField value={q} onChangeText={setQ} maxLength={LIMITS.search} placeholder="Search the log" accessibilityLabel="Search the audit log" />
      <ChipRow options={LEVELS} value={level} onChange={setLevel} />
      <Card>
        {rows.length === 0 && <Text style={[ui.subtitle, { padding: 16 }]}>Nothing matches.</Text>}
        {rows.map((e, i) => (
          <View key={e.id} style={[ui.row, i > 0 && ui.rowDivider]}>
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{e.actor} · {e.action}</Text>
              <Text style={ui.subtitle}>{e.target} · {whenLabel(e.at, TODAY)}</Text>
            </View>
            {e.level === 'warning' && <Pill label="Check" tone="amber" />}
          </View>
        ))}
      </Card>
    </ScrollView>
  )
}
