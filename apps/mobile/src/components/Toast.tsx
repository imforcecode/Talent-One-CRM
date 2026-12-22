import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Animated, StyleSheet, Text } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { colors } from '@shared/theme'

type ToastTone = 'done' | 'warn'

/** Short confirmation shown near the bottom of the screen. Clear `message` to hide it. */
export function Toast({ message, tone = 'done', onHide }: { message: string | null; tone?: ToastTone; onHide: () => void }) {
  const opacity = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!message) return
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start()
    const t = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(onHide)
    }, tone === 'warn' ? 6000 : 3000)
    return () => clearTimeout(t)
  }, [message, tone, onHide, opacity])

  if (!message) return null
  return (
    <Animated.View style={[styles.toast, { opacity }]} accessibilityLiveRegion="polite" pointerEvents="none">
      <Feather name={tone === 'warn' ? 'alert-circle' : 'check'} size={15} color={tone === 'warn' ? '#FBBF24' : '#fff'} />
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  )
}

const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {})

/** App-wide toast. Screens call `useToast()('Saved')`, or pass 'warn' when something could not be done. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null)
  const show = useCallback((message: string, tone: ToastTone = 'done') => setToast({ message, tone }), [])
  const hide = useCallback(() => setToast(null), [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <Toast message={toast?.message ?? null} tone={toast?.tone} onHide={hide} />
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

const styles = StyleSheet.create({
  toast: {
    position: 'absolute', left: 16, right: 16, bottom: 96,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12,
  },
  text: { color: '#fff', fontSize: 13, flex: 1 },
})
