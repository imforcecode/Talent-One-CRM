import { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import Svg, { Rect } from 'react-native-svg'
import { SIGN_IN_FINE_PRINT, approvalNumber, checkWorkAccount, signInWait, type DirectoryUser } from '@shared/auth'
import { colors } from '@shared/theme'
import { useSession } from './session'
import { LIMITS } from '@shared/limits'

type Step = { kind: 'email' } | { kind: 'microsoft'; user: DirectoryUser } | { kind: 'approve'; user: DirectoryUser }

/**
 * Sign-in on the phone. No sign-up: Microsoft 365 work account, approved in
 * Microsoft Authenticator, and only people IT admin has added get in.
 */
export function SignInScreen() {
  const { signIn } = useSession()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState<Step>({ kind: 'email' })
  const [failures, setFailures] = useState<number[]>([])

  useEffect(() => {
    if (step.kind !== 'microsoft') return
    const t = setTimeout(() => setStep({ kind: 'approve', user: step.user }), 1200)
    return () => clearTimeout(t)
  }, [step])

  function submit() {
    const wait = signInWait(failures, Date.now())
    if (wait > 0) { setError(`Too many tries. Wait ${wait} seconds and try again.`); return }
    const check = checkWorkAccount(email)
    if (!check.ok) { setFailures((f) => [...f, Date.now()]); setError(check.message); return }
    setError('')
    setStep({ kind: 'microsoft', user: check.user })
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <View style={s.brandRow}>
            <View style={s.logo}><Feather name="target" size={20} color="#fff" /></View>
            <View>
              <Text style={s.brand}>Talent One</Text>
              <Text style={s.by}>by IMFORCE</Text>
            </View>
          </View>

          <View style={s.card}>
            {step.kind === 'email' && (
              <>
                <Text style={s.h1}>Sign in</Text>
                <Text style={s.muted}>Use your Talent One work account.</Text>
                <Text style={s.label}>Work email</Text>
                <TextInput maxLength={LIMITS.email} value={email} onChangeText={(t) => { setEmail(t); setError('') }} placeholder="name@talentone.example"
                  placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
                  autoComplete="email" textContentType="username" returnKeyType="go" onSubmitEditing={submit}
                  style={[s.input, !!error && { borderColor: '#DC2626' }]} accessibilityLabel="Work email" />
                {!!error && <Text style={s.error} accessibilityRole="alert">{error}</Text>}
                <Pressable onPress={submit} style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                  <MicrosoftMark />
                  <Text style={s.primaryText}>Sign in with Microsoft</Text>
                </Pressable>
              </>
            )}

            {step.kind === 'microsoft' && (
              <View style={{ alignItems: 'center', paddingVertical: 24 }} accessibilityLiveRegion="polite">
                <ActivityIndicator color={colors.textMuted} />
                <Text style={[s.h2, { marginTop: 14 }]}>Checking with Microsoft…</Text>
                <Text style={s.muted}>{step.user.email}</Text>
              </View>
            )}

            {step.kind === 'approve' && (
              <View style={{ alignItems: 'center' }}>
                <Pressable onPress={() => setStep({ kind: 'email' })} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 }} hitSlop={8}>
                  <Feather name="arrow-left" size={14} color={colors.textMuted} />
                  <Text style={s.muted}>Use another account</Text>
                </Pressable>
                <View style={s.phoneIcon}><Feather name="smartphone" size={22} color="#1D4ED8" /></View>
                <Text style={s.h2}>Approve sign-in</Text>
                <Text style={[s.muted, { textAlign: 'center' }]}>Open Microsoft Authenticator and enter this number.</Text>
                <Text style={s.number}>{approvalNumber(step.user.email)}</Text>
                <Text style={s.muted}>{step.user.email}</Text>
                <Pressable onPress={() => signIn(step.user)} style={({ pressed }) => [s.primary, { alignSelf: 'stretch' }, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                  <Text style={s.primaryText}>I've approved it</Text>
                </Pressable>
                <Text style={[s.fine, { textAlign: 'center', marginTop: 8 }]}>Demo: Microsoft's approval is simulated until the company's Microsoft 365 is connected.</Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 18 }}>
            <Feather name="lock" size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
            <Text style={[s.fine, { flex: 1 }]}>{SIGN_IN_FINE_PRINT}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Feather name="shield" size={13} color={colors.textMuted} style={{ marginTop: 2 }} />
            <Text style={[s.fine, { flex: 1 }]}>Personal information is handled under POPIA.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function MicrosoftMark() {
  return (
    <Svg width={16} height={16} viewBox="0 0 21 21">
      <Rect x={1} y={1} width={9} height={9} fill="#F25022" />
      <Rect x={11} y={1} width={9} height={9} fill="#7FBA00" />
      <Rect x={1} y={11} width={9} height={9} fill="#00A4EF" />
      <Rect x={11} y={11} width={9} height={9} fill="#FFB900" />
    </Svg>
  )
}

const s = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center', marginBottom: 28 },
  logo: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  brand: { fontSize: 17, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  by: { fontSize: 10.5, color: colors.textMuted },
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 22 },
  h1: { fontSize: 22, fontWeight: '700', color: colors.ink },
  h2: { fontSize: 17, fontWeight: '600', color: colors.ink, marginTop: 4 },
  muted: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text, marginTop: 22, marginBottom: 6 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 14, fontSize: 15, color: colors.ink, backgroundColor: colors.surface },
  error: { fontSize: 12.5, color: '#B91C1C', marginTop: 8, lineHeight: 18 },
  primary: { marginTop: 18, height: 48, borderRadius: 12, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  phoneIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#EEF4FF', alignItems: 'center', justifyContent: 'center', marginTop: 14, marginBottom: 8 },
  number: { fontSize: 44, fontWeight: '700', color: colors.ink, letterSpacing: 2, marginTop: 12, fontVariant: ['tabular-nums'] },
  fine: { fontSize: 11.5, color: colors.textMuted, lineHeight: 17 },
})
