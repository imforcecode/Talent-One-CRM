import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { linkLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { LinkRef } from '@shared/types'
import { useRecruitment } from '../state/recruitment'

/** Small chips that open the candidate or job a record is about. */
export function LinkChips({ links }: { links: LinkRef[] }) {
  const { state } = useRecruitment()
  const router = useRouter()
  if (links.length === 0) return null
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {links.map((l) => (
        <Pressable key={`${l.kind}-${l.id}`} onPress={() => router.push(l.kind === 'candidate' ? `/candidate/${l.id}` : `/job/${l.id}`)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#F1EFEB' }}>
          <Feather name={l.kind === 'candidate' ? 'user' : 'briefcase'} size={11} color={colors.text} />
          <Text style={{ fontSize: 11.5, fontWeight: '500', color: colors.text }}>{linkLabel(state, l)}</Text>
        </Pressable>
      ))}
    </View>
  )
}
