import { useState } from 'react'
import { Pressable, ScrollView, Switch, Text, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { NOTIFY_KINDS } from '@shared/notifications'
import { RECORDING_NOTICE } from '@shared/dialler'
import { colors } from '@shared/theme'
import type { Role } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useSession, useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, SectionHeader, styles as ui } from '../../components/ui'
import { TextBox } from '../../components/kit'

export const ROLE_LABELS: Record<Role, string> = { recruitment: 'Recruitment', sales: 'Sales', hr: 'HR', management: 'Management', it_admin: 'IT Admin' }

/** The signed-in person's own settings. */
export function AccountScreen() {
  const user = useUser()
  const { signOut } = useSession()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [signature, setSignature] = useState(state.account.signature)
  const changed = signature !== state.account.signature

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 18 }} keyboardShouldPersistTaps="handled">
      <Card style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar initials={user.initials} color={user.color} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '600', color: colors.ink }}>{user.name}</Text>
          <Text style={ui.subtitle}>{user.title} · {ROLE_LABELS[user.role]}</Text>
          <Text style={ui.subtitle}>{user.email}</Text>
        </View>
      </Card>
      <Text style={[ui.subtitle, { marginTop: -10 }]}>Your name, title and role come from Microsoft 365 and IT admin.</Text>

      <View>
        <SectionHeader title="Email signature" />
        <TextBox value={signature} onChangeText={setSignature} accessibilityLabel="Email signature" style={{ minHeight: 100 }} />
        <Button label="Save signature" variant="primary" disabled={!changed} style={{ marginTop: 8, opacity: changed ? 1 : 0.4 }}
          onPress={() => { dispatch({ type: 'updateAccount', changes: { signature } }); toast('Signature saved') }} />
      </View>

      <View>
        <SectionHeader title="Notifications" />
        <Card>
          {NOTIFY_KINDS.map((k, i) => (
            <View key={k.kind} style={[ui.row, i > 0 && ui.rowDivider]}>
              <View style={{ flex: 1 }}>
                <Text style={ui.title}>{k.label}</Text>
                <Text style={ui.subtitle}>{k.detail}</Text>
              </View>
              <Switch value={state.account.notify[k.kind]} accessibilityLabel={k.label}
                trackColor={{ true: colors.ink, false: '#D9D6D0' }} thumbColor="#fff"
                onValueChange={(v) => dispatch({ type: 'updateAccount', changes: { notify: { ...state.account.notify, [k.kind]: v } } })} />
            </View>
          ))}
        </Card>
      </View>

      <View>
        <SectionHeader title="Calls" />
        <Card style={{ padding: 16, gap: 10 }}>
          <Text style={{ fontSize: 13.5, color: colors.text }}>People you call see {state.account.callerId}.</Text>
          <Text style={{ fontSize: 13.5, color: colors.text, lineHeight: 20 }}>Every call is recorded automatically to the CRM's storage. {RECORDING_NOTICE} If the caller objects, tap Stop rec.</Text>
        </Card>
      </View>

      <View>
        <SectionHeader title="Sign-in and security" />
        <Card style={{ padding: 16, gap: 12 }}>
          <Text style={{ fontSize: 13.5, color: colors.text, lineHeight: 20 }}>You sign in with your Microsoft 365 work account and approve it in Microsoft Authenticator.</Text>
          <Pressable onPress={signOut} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="button">
            <Feather name="log-out" size={16} color="#B91C1C" />
            <Text style={{ fontSize: 14, fontWeight: '600', color: '#B91C1C' }}>Sign out</Text>
          </Pressable>
        </Card>
      </View>
    </ScrollView>
  )
}
