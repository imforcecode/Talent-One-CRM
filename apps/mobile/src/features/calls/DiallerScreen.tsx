import { useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { KEYPAD, cleanNumber, formatNumber, searchPhoneBook } from '@shared/dialler'
import { phoneBookFor } from '@shared/recruitment'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useCall } from '../../calls/CallProvider'
import { styles as ui } from '../../components/ui'
import { LIMITS } from '@shared/limits'

/** On-screen dialler: type a number or a name, or tap the keypad. */
export function DiallerScreen() {
  const { state } = useRecruitment()
  const { dial, testIncoming, busy } = useCall()
  const [entry, setEntry] = useState('')
  const book = useMemo(() => phoneBookFor(state), [state])
  const matches = searchPhoneBook(entry, book)
  const number = cleanNumber(entry)
  const canCall = number.replace(/\D/g, '').length >= 3

  const recent = useMemo(() => {
    const seen = new Set<string>()
    return [...state.calls]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .filter((c) => c.number && !seen.has(c.number) && seen.add(c.number))
      .slice(0, 4)
  }, [state.calls])

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={ui.subtitle}>Calls open on top of the app. Tap “Keep browsing” during a call to use the rest of the CRM.</Text>

      <View style={s.entryRow}>
        <TextInput maxLength={LIMITS.short} value={entry} onChangeText={setEntry} placeholder="Number or name" placeholderTextColor={colors.placeholder}
          style={s.entry} autoCorrect={false} accessibilityLabel="Number or name to call" />
        {!!entry && (
          <Pressable onPress={() => setEntry((e) => e.slice(0, -1))} onLongPress={() => setEntry('')} hitSlop={8} accessibilityLabel="Delete">
            <Feather name="delete" size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      {matches.length > 0 && (
        <View style={s.card}>
          {matches.map((c, i) => (
            <Pressable key={c.number} onPress={() => { dial(c.number, c.name); setEntry('') }}
              style={({ pressed }) => [s.match, i > 0 && s.divider, pressed && { backgroundColor: colors.surfaceMuted }]}>
              <View style={{ flex: 1 }}>
                <Text style={ui.title} numberOfLines={1}>{c.name}</Text>
                <Text style={ui.subtitle} numberOfLines={1}>{formatNumber(c.number)} · {c.detail}</Text>
              </View>
              <Feather name="phone" size={16} color="#15803D" />
            </Pressable>
          ))}
        </View>
      )}

      <View style={s.pad}>
        {KEYPAD.map((k) => (
          <Pressable key={k.key} onPress={() => setEntry((e) => e + k.key)} accessibilityLabel={k.key}
            style={({ pressed }) => [s.key, pressed && { backgroundColor: colors.surfaceMuted }]}>
            <Text style={s.keyText}>{k.key}</Text>
            <Text style={s.letters}>{k.letters || ' '}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable disabled={!canCall || busy} onPress={() => { dial(number); setEntry('') }}
        style={[s.callButton, (!canCall || busy) && { opacity: 0.4 }]} accessibilityRole="button" accessibilityLabel="Call">
        <Feather name="phone" size={22} color="#fff" />
      </Pressable>

      {recent.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <Text style={s.section}>Recent</Text>
          <View style={s.card}>
            {recent.map((c, i) => (
              <Pressable key={c.id} onPress={() => dial(c.number, c.contact)}
                style={({ pressed }) => [s.match, i > 0 && s.divider, pressed && { backgroundColor: colors.surfaceMuted }]}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.title} numberOfLines={1}>{c.contact}</Text>
                  <Text style={ui.subtitle}>{formatNumber(c.number)}</Text>
                </View>
                <Feather name="phone" size={16} color="#15803D" />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Pressable onPress={testIncoming} disabled={busy} style={{ alignSelf: 'center', marginTop: 20, padding: 8 }}>
        <Text style={ui.link}>Test an incoming call</Text>
      </Pressable>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 },
  entry: { flex: 1, minWidth: 0, outlineWidth: 0, fontSize: 22, fontWeight: '600', color: colors.ink, paddingVertical: 12, letterSpacing: 0.5 },
  card: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, marginTop: 10, overflow: 'hidden' },
  match: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 20, alignSelf: 'center', width: 276 },
  key: { width: 76, height: 64, borderRadius: 32, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 24, fontWeight: '600', color: colors.ink },
  letters: { fontSize: 9.5, letterSpacing: 1.5, color: colors.textMuted, marginTop: -2 },
  callButton: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: 18 },
  section: { fontSize: 12, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 },
})
