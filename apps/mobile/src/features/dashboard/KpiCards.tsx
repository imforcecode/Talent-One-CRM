import { StyleSheet, Text, View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'
import { sparklinePoints } from '@shared/chart'
import { colors, tones } from '@shared/theme'
import type { Kpi } from '@shared/types'

export function KpiCards({ kpis }: { kpis: Kpi[] }) {
  return (
    <View style={s.grid}>
      {kpis.map((k) => {
        const t = tones[k.tone]
        return (
          <View key={k.id} style={[s.card, { backgroundColor: t.bg, borderColor: t.border }]}>
            <View style={s.top}>
              <Text style={[s.label, { color: t.fg }]} numberOfLines={2}>{k.label}</Text>
              {k.badge && <View style={s.badge}><Text style={[s.badgeText, { color: t.fg }]}>{k.badge}</Text></View>}
            </View>
            <View style={s.middle}>
              <Text style={s.value}>{k.value}</Text>
              {k.trend && (
                <Svg width={56} height={24} viewBox="0 0 56 24">
                  <Polyline points={sparklinePoints(k.trend, 56, 24, 2)} fill="none" stroke={colors.trend}
                    strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              )}
              {k.progress !== undefined && <Text style={s.percent}>{k.progress}%</Text>}
            </View>
            {k.note && <Text style={s.note}>{k.note}</Text>}
            {k.progress !== undefined && (
              <View style={s.track}><View style={[s.fill, { width: `${k.progress}%` }]} /></View>
            )}
          </View>
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  card: { width: '48.5%', flexGrow: 1, borderWidth: 1, borderRadius: 20, padding: 14 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 },
  label: { flex: 1, fontSize: 12.5, fontWeight: '500' },
  badge: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontSize: 10.5, fontWeight: '700' },
  middle: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8 },
  value: { fontSize: 26, fontWeight: '700', color: colors.ink, letterSpacing: -0.5 },
  percent: { fontSize: 12.5, fontWeight: '700', color: '#0F766E', marginBottom: 3 },
  note: { fontSize: 11.5, color: '#57554F', marginTop: 6 },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.8)', marginTop: 10 },
  fill: { height: 7, borderRadius: 4, backgroundColor: colors.success },
})
