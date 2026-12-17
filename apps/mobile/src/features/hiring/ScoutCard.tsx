import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Feather } from '@expo/vector-icons'
import { ALL_HELPERS } from '@shared/insights'
import { filterSignals, foundAgo } from '@shared/scout'
import { colors, tones } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { Card, styles as ui } from '../../components/ui'
import { nowStamp } from '../sales/ids'

/** The job post scout, featured on Smart Helpers for HR and Management. */
export function ScoutCard({ toggle }: { toggle?: ReactNode }) {
  const { state } = useRecruitment()
  const router = useRouter()
  const h = ALL_HELPERS.find((x) => x.id === 'job-scout')!
  const fresh = filterSignals(state.signals, 'New').slice(0, 3)
  const now = nowStamp()
  return (
    <Card style={{ padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: tones.blue.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name="radio" size={17} color={tones.blue.fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ui.title}>{h.name}</Text>
          <Text style={ui.subtitle}>{h.description}</Text>
        </View>
        {toggle}
      </View>
      {fresh.map((x) => (
        <Pressable key={x.id} onPress={() => router.push(`/signal/${x.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
          <Feather name={x.urgent ? 'zap' : 'circle'} size={11} color={x.urgent ? '#EA580C' : colors.accent} />
          <Text style={{ flex: 1, fontSize: 13, color: colors.ink }} numberOfLines={1}>{x.company} · {x.roles}</Text>
          <Text style={{ fontSize: 11.5, color: colors.textMuted }}>{foundAgo(x.foundAt, now)}</Text>
        </Pressable>
      ))}
      <Pressable onPress={() => router.push('/hiring')} hitSlop={6}><Text style={ui.link}>See every company hiring</Text></Pressable>
    </Card>
  )
}
