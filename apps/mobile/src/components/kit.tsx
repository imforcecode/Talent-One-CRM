// Small building blocks for list screens.
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors } from '@shared/theme'
import { LIMITS } from '@shared/limits'

export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={s.titleRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  )
}

export function SearchField(props: TextInputProps) {
  return (
    <View style={s.search}>
      <Feather name="search" size={16} color={colors.placeholder} />
      <TextInput placeholderTextColor={colors.placeholder} autoCorrect={false} maxLength={LIMITS.search} style={s.searchInput} {...props} />
    </View>
  )
}

export function ChipRow<T extends string>({ options, value, onChange, label }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; label?: (v: T) => string
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
      {options.map((o) => {
        const on = o === value
        return (
          <Pressable key={o} onPress={() => onChange(o)} style={[s.chip, on && s.chipOn]} accessibilityState={{ selected: on }}>
            <Text style={[s.chipText, on && { color: '#fff' }]}>{label ? label(o) : o}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

export function IconButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={6} style={s.iconButton}>
      <Feather name={icon} size={18} color="#FFFFFF" />
    </Pressable>
  )
}

export const s = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink, letterSpacing: -0.4 },
  subtitle: { fontSize: 12.5, color: colors.textMuted, marginTop: 2 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, paddingHorizontal: 12, marginTop: 14 },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink },
  chip: { height: 34, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  textBox: { minHeight: 120, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface, padding: 12, fontSize: 14, lineHeight: 20, color: colors.ink },
  iconButton: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
})

/** Multi-line text box used for replies and notes. */
export function TextBox(props: TextInputProps) {
  return <TextInput multiline textAlignVertical="top" placeholderTextColor={colors.placeholder} maxLength={LIMITS.message} {...props} style={[s.textBox, props.style]} />
}

export const fields = StyleSheet.create({
  label: { fontSize: 12.5, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 12, fontSize: 15, color: colors.ink, backgroundColor: colors.surface },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
})
