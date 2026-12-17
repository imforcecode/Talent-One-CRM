import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { linkLabel } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { LinkRef } from '@shared/types'

const ROUTE: Record<LinkRef['kind'], string> = { candidate: '/candidate', job: '/job', lead: '/lead', client: '/client' }
const ICON = { candidate: 'user', job: 'briefcase', lead: 'target', client: 'home' } as const
import { useRecruitment } from '../state/recruitment'
import { useUser } from '../auth/session'
import { can, type Permission } from '@shared/permissions'

const NEEDS: Record<LinkRef['kind'], Permission> = { candidate: 'candidates.view', job: 'candidates.view', lead: 'signals.view', client: 'leads.edit' }

/** Small chips that open the candidate, job, lead or client a record is about. */
export function LinkChips({ links }: { links: LinkRef[] }) {
  const { state } = useRecruitment()
  const router = useRouter()
  const { role } = useUser()
  // Leave out records this department can't open (HR never sees candidates or jobs).
  links = links.filter((l) => l.kind === 'lead' || (l.kind === 'client' && role === 'recruitment') || can(role, NEEDS[l.kind]))
  if (links.length === 0) return null
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {links.map((l) => (
        <Pressable key={`${l.kind}-${l.id}`} onPress={() => router.push(`${ROUTE[l.kind]}/${l.id}` as never)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#F1EFEB' }}>
          <Feather name={ICON[l.kind]} size={11} color={colors.text} />
          <Text style={{ fontSize: 11.5, fontWeight: '500', color: colors.text }}>{linkLabel(state, l)}</Text>
        </Pressable>
      ))}
    </View>
  )
}
