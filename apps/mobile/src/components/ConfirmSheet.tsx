import { Modal, StyleSheet, Text, View } from 'react-native'
import { colors } from '@shared/theme'
import { Button, styles as ui } from './ui'

/** Asks before something important happens. */
export function ConfirmSheet({ visible, title, message, action, onConfirm, onClose }: {
  visible: boolean
  title: string
  message: string
  action: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet} accessibilityViewIsModal>
          <Text style={[ui.title, { fontSize: 17 }]}>{title}</Text>
          <Text style={s.message}>{message}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 18 }}>
            <Button label="Cancel" style={{ flex: 1 }} onPress={onClose} />
            <Button label={action} variant="primary" style={{ flex: 1 }} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,20,19,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 36 },
  message: { fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 8 },
})
