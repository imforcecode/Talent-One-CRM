import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Table2, LineChart } from 'lucide-react'
import type { PipelineTrend } from '@shared/types'
import { Card, CardHeader } from '../../components/ui'

const HEIGHT = 240
const PAD = { top: 12, right: 26, bottom: 28, left: 34 }

/** Round the top of the y-axis up to a tidy step, with 4 gridlines. */
function niceScale(max: number) {
  const raw = Math.max(1, max) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) }
}

export function PipelineSnapshot({ trend, title = 'Pipeline, last 8 weeks', link = { to: '/matches', label: 'Open board' } }: {
  trend: PipelineTrend
  title?: string
  link?: { to: string; label: string }
}) {
  const { weeks, series } = trend
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)

  const wrap = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [table])

  const shown = series.filter((s) => !hidden.has(s.id))
  const { top, ticks } = niceScale(Math.max(0, ...shown.flatMap((s) => s.values)))
  const plotW = width - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (weeks.length === 1 ? plotW / 2 : (i / (weeks.length - 1)) * plotW)
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH
  const last = weeks.length - 1
  const active = hover ?? last

  function toggle(id: string) {
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else if (shown.length > 1) next.add(id) // keep at least one line on the chart
    setHidden(next)
  }

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - box.left - PAD.left
    setHover(Math.min(last, Math.max(0, Math.round((px / plotW) * last))))
  }

  // Tooltip sits beside the crosshair, flipped to the left near the right edge.
  const tipLeft = x(active) > width - 190

  return (
    <Card>
      <CardHeader
        title={title}
        action={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTable(!table)}
              className="inline-flex items-center gap-1.5 text-[12px] text-[#686661] hover:text-[#141413]"
              aria-pressed={table}
            >
              {table ? <LineChart size={14} /> : <Table2 size={14} />} {table ? 'Chart' : 'Table'}
            </button>
            <Link to={link.to} className="text-[12px] text-[#1D4ED8] font-medium">{link.label}</Link>
          </div>
        }
      />

      {/* Legend: click to show or hide a stage. Values are the latest week. */}
      <div className="px-5 pb-3 flex flex-wrap gap-2">
        {series.map((s) => {
          const off = hidden.has(s.id)
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => toggle(s.id)}
              aria-pressed={!off}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px] transition-colors ${
                off ? 'border-[#ECEAE6] text-[#9C9991]' : 'border-[#E2DFDA] text-[#141413] bg-[#FBFAF8]'
              }`}
            >
              <span className="w-3 h-[3px] rounded-full" style={{ background: off ? '#D6D3CD' : s.color }} />
              {s.label}
              <span className="tabular-nums font-semibold">{s.values[active]}</span>
            </button>
          )
        })}
      </div>

      <div ref={wrap} className="px-5 pb-5">
        {table ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px] tabular-nums">
              <thead>
                <tr className="text-[#686661]">
                  <th className="text-left font-medium py-1.5 pr-3">Stage</th>
                  {weeks.map((w) => <th key={w} className="text-right font-medium py-1.5 px-2 whitespace-nowrap">{w}</th>)}
                </tr>
              </thead>
              <tbody>
                {series.map((s) => (
                  <tr key={s.id} className="border-t border-[#F0EEEA]">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{s.label}</td>
                    {s.values.map((v, i) => <td key={i} className="text-right py-1.5 px-2">{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="relative">
            <svg
              width={width}
              height={HEIGHT}
              className="block touch-none"
              role="img"
              aria-label={`${title}: weekly counts, ${weeks[0]} to ${weeks[last]}`}
              onPointerMove={onMove}
              onPointerLeave={() => setHover(null)}
            >
              {/* Grid and y-axis */}
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="#F0EEEA" />
                  <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="#9C9991">{t}</text>
                </g>
              ))}
              {/* x-axis labels */}
              {weeks.map((w, i) => (
                <text key={w} x={x(i)} y={HEIGHT - 8} textAnchor="middle" fontSize="11"
                  fill={i === active ? '#141413' : '#9C9991'} fontWeight={i === active ? 600 : 400}>
                  {w}
                </text>
              ))}
              {/* Crosshair */}
              {hover !== null && (
                <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="#D6D3CD" strokeDasharray="3 3" />
              )}
              {/* Lines */}
              {shown.map((s) => (
                <polyline
                  key={s.id}
                  points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
              {/* Markers at the active week, with a white ring so overlaps stay readable */}
              {shown.map((s) => (
                <circle key={s.id} cx={x(active)} cy={y(s.values[active])} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />
              ))}
            </svg>

            {hover !== null && (
              <div
                className="pointer-events-none absolute top-2 z-10 w-[170px] rounded-xl border border-[#ECEAE6] bg-white px-3 py-2 shadow-[0_6px_20px_rgba(16,24,40,.08)]"
                style={tipLeft ? { left: x(hover) - 182 } : { left: x(hover) + 12 }}
              >
                <div className="text-[11.5px] text-[#686661] mb-1">Week of {weeks[hover]}</div>
                {[...shown].sort((a, b) => b.values[hover] - a.values[hover]).map((s) => (
                  <div key={s.id} className="flex items-center gap-2 text-[12px] leading-5">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    <span className="flex-1 text-[#141413]">{s.label}</span>
                    <span className="tabular-nums font-semibold">{s.values[hover]}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
