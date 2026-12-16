import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import { colors, tones, type Tone } from '@shared/theme'

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.link}>{action}</Text>
        </Pressable>
      )}
    </View>
  )
}

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = tones[tone]
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  )
}

export function Avatar({ initials, color, size = 36 }: { initials: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '600', fontSize: Math.round(size * 0.34) }}>{initials}</Text>
    </View>
  )
}

type ButtonProps = PressableProps & { label: string; variant?: 'primary' | 'secondary'; icon?: ReactNode; style?: StyleProp<ViewStyle> }

export function Button({ label, variant = 'secondary', icon, style, ...props }: ButtonProps) {
  const primary = variant === 'primary'
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, primary ? styles.buttonPrimary : styles.buttonSecondary, pressed && { opacity: 0.85 }, style]}
      {...props}
    >
      {icon}
      <Text style={[styles.buttonText, { color: primary ? '#fff' : colors.ink }]}>{label}</Text>
    </Pressable>
  )
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    overflow: 'hidden',
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  link: { fontSize: 12.5, fontWeight: '600', color: colors.link },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: '600' },
  button: { height: 42, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  buttonPrimary: { backgroundColor: colors.ink },
  buttonSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  buttonText: { fontSize: 13.5, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  rowDivider: { borderTopWidth: 1, borderTopColor: '#F3F1ED' },
  title: { fontSize: 14, fontWeight: '600', color: colors.ink },
  subtitle: { fontSize: 12, color: colors.textFaint, marginTop: 1 },
})
