import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg'
import { colors } from '@shared/theme'
import type { PipelineTrend } from '@shared/types'

const HEIGHT = 190
const PAD = { top: 10, right: 22, bottom: 24, left: 28 }

function niceScale(max: number) {
  const raw = Math.max(1, max) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) }
}

/** Multi-line pipeline chart. Tap a week to read its numbers; tap a stage to hide it. */
export function PipelineChart({ trend }: { trend: PipelineTrend }) {
  const { weeks, series } = trend
  const last = weeks.length - 1
  const [width, setWidth] = useState(300)
  const [active, setActive] = useState(last)
  const [hidden, setHidden] = useState<Set<string>>(new Set())

  const shown = series.filter((s) => !hidden.has(s.id))
  const { top, ticks } = niceScale(Math.max(0, ...shown.flatMap((s) => s.values)))
  const plotW = width - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (i / Math.max(1, last)) * plotW
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH

  function toggle(id: string) {
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else if (shown.length > 1) next.add(id)
    setHidden(next)
  }

  return (
    <View>
      <Text style={s.week}>Week of {weeks[active]}</Text>
      <View style={s.legend}>
        {series.map((ser) => {
          const off = hidden.has(ser.id)
          return (
            <Pressable key={ser.id} onPress={() => toggle(ser.id)} style={[s.chip, off && s.chipOff]}
              accessibilityRole="button" accessibilityState={{ selected: !off }}
              accessibilityLabel={`${ser.label}, ${ser.values[active]}`}>
              <View style={[s.swatch, { backgroundColor: off ? '#D6D3CD' : ser.color }]} />
              <Text style={[s.chipText, off && { color: colors.textMuted }]}>{ser.label}</Text>
              <Text style={[s.chipValue, off && { color: colors.textMuted }]}>{ser.values[active]}</Text>
            </Pressable>
          )
        })}
      </View>

      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: HEIGHT }}>
        <Svg width={width} height={HEIGHT}>
          {ticks.map((t) => (
            <Line key={`g${t}`} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#F0EEEA" />
          ))}
          {ticks.map((t) => (
            <SvgText key={`t${t}`} x={PAD.left - 6} y={y(t) + 3.5} fontSize={10} fill="#9C9991" textAnchor="end">{t}</SvgText>
          ))}
          {weeks.map((w, i) => (i % 2 === last % 2 || i === active) && (
            <SvgText key={w} x={x(i)} y={HEIGHT - 6} fontSize={10} textAnchor="middle"
              fill={i === active ? colors.ink : '#9C9991'} fontWeight={i === active ? '600' : '400'}>{w}</SvgText>
          ))}
          <Line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} stroke="#D6D3CD" strokeDasharray="3 3" />
          {shown.map((ser) => (
            <Polyline key={ser.id} points={ser.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
              fill="none" stroke={ser.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {shown.map((ser) => (
            <Circle key={`c${ser.id}`} cx={x(active)} cy={y(ser.values[active])} r={4.5} fill={ser.color} stroke="#fff" strokeWidth={2} />
          ))}
        </Svg>
        {/* Tap targets: one column per week, wider than the marks */}
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {weeks.map((w, i) => (
            <Pressable key={w} onPress={() => setActive(i)} accessibilityLabel={`Week of ${w}`}
              style={{ position: 'absolute', top: 0, bottom: 0, left: x(i) - plotW / last / 2, width: plotW / Math.max(1, last) }} />
          ))}
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  week: { fontSize: 12, color: colors.textMuted, marginBottom: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#E2DFDA', backgroundColor: '#FBFAF8', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  chipOff: { borderColor: '#ECEAE6', backgroundColor: 'transparent' },
  swatch: { width: 12, height: 3, borderRadius: 2 },
  chipText: { fontSize: 11.5, color: colors.ink },
  chipValue: { fontSize: 11.5, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
})
