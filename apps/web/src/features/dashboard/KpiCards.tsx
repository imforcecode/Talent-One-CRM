import { sparklinePoints } from '@shared/chart'
import { colors, tones } from '@shared/theme'
import type { Kpi } from '@shared/types'

function Sparkline({ values }: { values: number[] }) {
  return (
    <svg width="80" height="32" viewBox="0 0 96 36" aria-hidden className="shrink min-w-0 max-w-[40%]">
      <polyline points={sparklinePoints(values, 96, 36, 3)} fill="none" stroke={colors.trend}
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function KpiCards({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
      {kpis.map((k) => {
        const t = tones[k.tone]
        return (
          <div key={k.id}
            className="rounded-[22px] p-4 md:px-6 md:py-5 border shadow-[0_1px_2px_rgba(16,24,40,.03)] transition hover:-translate-y-px hover:shadow-[0_6px_18px_rgba(16,24,40,.05)]"
            style={{ background: `linear-gradient(135deg, ${t.bg} 0%, #ffffff 100%)`, borderColor: t.border }}>
            <div className="flex items-start justify-between gap-2">
              <span className="text-[13px] md:text-[15px] font-medium" style={{ color: t.fg }}>{k.label}</span>
              {k.badge && (
                <span className="text-[11px] md:text-[12.5px] font-semibold px-2.5 py-0.5 rounded-full bg-white/90 whitespace-nowrap" style={{ color: t.fg }}>
                  {k.badge}
                </span>
              )}
            </div>

            <div className="flex items-end justify-between gap-3 mt-2.5">
              <div className="min-w-0">
                <div className="text-[26px] md:text-[32px] leading-none font-bold tracking-tight text-[#141413]">{k.value}</div>
                {k.note && <div className="text-[12px] md:text-[14px] text-[#57554F] mt-2.5 whitespace-nowrap">{k.note}</div>}
              </div>
              {k.trend && <Sparkline values={k.trend} />}
              {k.progress !== undefined && (
                <span className="text-[12px] md:text-[14px] font-semibold text-[#0F766E] pb-0.5">{k.progress}%</span>
              )}
            </div>

            {k.progress !== undefined && (
              <div className="h-2 rounded-full bg-white/80 mt-3" role="progressbar" aria-valuenow={k.progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-2 rounded-full" style={{ width: `${k.progress}%`, background: colors.success }} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
