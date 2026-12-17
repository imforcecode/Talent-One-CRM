import { ScrollView, Text, View } from 'react-native'
import { MATRIX, PERMISSION_LABELS, type Permission } from '@shared/permissions'
import { colors } from '@shared/theme'
import { Card, styles as ui } from '../../components/ui'
import { ROLE_LABELS } from '../account/AccountScreen'
import { Hint } from './bits'

export function PermissionsScreen() {
  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 10 }}>
      <Hint>What each department can do. The server checks this on every request. Changing it is a reviewed change to the app.</Hint>
      <Card>
        {(Object.keys(MATRIX) as Permission[]).map((p, i) => (
          <View key={p} style={[ui.row, i > 0 && ui.rowDivider]}>
            <View style={{ flex: 1 }}>
              <Text style={ui.title}>{PERMISSION_LABELS[p]}</Text>
              <Text style={ui.subtitle}>{MATRIX[p].map((r) => ROLE_LABELS[r]).join(', ')}</Text>
            </View>
          </View>
        ))}
      </Card>
    </ScrollView>
  )
}
