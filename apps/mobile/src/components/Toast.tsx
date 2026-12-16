import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, Text } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors } from '@shared/theme'

/** Short confirmation shown above the tab bar. Clear `message` to hide it. */
export function Toast({ message, onHide }: { message: string | null; onHide: () => void }) {
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!message) return
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start()
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(onHide)
    }, 2400)
    return () => clearTimeout(t)
  }, [message, onHide, opacity])

  if (!message) return null
  return (
    <Animated.View style={[styles.toast, { opacity }]} accessibilityLiveRegion="polite">
      <Feather name="check" size={15} color="#fff" />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', left: 16, right: 16, bottom: 16,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12,
  },
  text: { color: '#fff', fontSize: 13, flex: 1 },
})
