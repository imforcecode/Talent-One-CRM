import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { COMPANY_DOMAINS, DIRECTORY } from '@shared/auth'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { MATRIX, PERMISSION_LABELS, type Permission } from '@shared/permissions'
import { colors, tones } from '@shared/theme'
import { useUser } from '../../auth/session'
import { Avatar, Card, Pill, SectionHeader, styles as ui } from '../../components/ui'
import { HomeTopBar } from '../dashboard/HomeTopBar'
import { ROLE_LABELS } from '../account/AccountScreen'
import { dashStyles as s } from '../sales/SalesDashboardScreen'

/** IT Admin's home: who can sign in, and what each department may do. */
export function ItAdminDashboardScreen() {
  const user = useUser()
  const active = DIRECTORY.filter((u) => u.active)

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={s.content}>
        <HomeTopBar />
        <View style={{ marginTop: 18 }}>
          <Text style={s.h1}>{greeting()}, {firstName(user)}</Text>
          <Text style={s.muted}>{longDate()}</Text>
          <Text style={s.muted}>{active.length} people can sign in · {DIRECTORY.length - active.length} switched off</Text>
        </View>

        <View style={s.section}>
          <SectionHeader title="People" />
          <Card>
            {DIRECTORY.map((u, i) => (
              <View key={u.id} style={[ui.row, i > 0 && ui.rowDivider]}>
                <Avatar initials={u.initials} color={u.color} size={32} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{u.name}</Text>
                  <Text style={ui.subtitle} numberOfLines={1}>{u.email}</Text>
                </View>
                <Pill label={u.active ? ROLE_LABELS[u.role] : 'Switched off'} tone={u.active ? 'neutral' : 'red'} />
              </View>
            ))}
          </Card>
        </View>

        <View style={s.section}>
          <SectionHeader title="Who does what" />
          <Card>
            {(Object.keys(MATRIX) as Permission[]).map((p, i) => (
              <View key={p} style={[ui.row, { alignItems: 'flex-start' }, i > 0 && ui.rowDivider]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title}>{PERMISSION_LABELS[p]}</Text>
                  <Text style={ui.subtitle}>{MATRIX[p].map((r) => ROLE_LABELS[r]).join(', ')}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>

        <View style={[s.section, { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: tones.blue.bg }]}>
          <Feather name="shield" size={15} color={tones.blue.fg} style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 12.5, lineHeight: 18, color: tones.blue.fg }}>
            Microsoft 365 sign-in only. There is no sign-up: only work accounts on {COMPANY_DOMAINS.join(', ')} that you’ve added can sign in.
          </Text>
        </View>
        <View style={{ height: 8, backgroundColor: colors.canvas }} />
      </ScrollView>
    </SafeAreaView>
  )
}
