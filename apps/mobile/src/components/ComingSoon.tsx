import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '@shared/theme'

export function ComingSoon({ title }: { title: string }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top']}>
      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>{title}</Text>
        <View style={{ marginTop: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#D6D4CE', borderRadius: 18, backgroundColor: colors.surface, padding: 32, alignItems: 'center' }}>
          <Text style={{ fontSize: 13, color: colors.textMuted }}>This screen is coming next.</Text>
        </View>
      </View>
    </SafeAreaView>
  )
}
