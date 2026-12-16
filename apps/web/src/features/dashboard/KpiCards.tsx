import { tones } from '@shared/theme'
import type { Kpi } from '@shared/types'

export function KpiCards({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4">
      {kpis.map((k) => {
        const t = tones[k.tone]
        return (
          <div key={k.id} className="rounded-2xl p-3.5 md:p-4 border"
            style={{ background: `linear-gradient(135deg, ${t.bg}, #fff)`, borderColor: t.border }}>
            <div className="text-[11.5px] md:text-[12px] font-medium" style={{ color: t.fg }}>{k.label}</div>
            <div className="text-[24px] md:text-[28px] font-bold tracking-tight mt-1">{k.value}</div>
            <div className="text-[11px] md:text-[11.5px] text-[#686661] leading-snug">{k.note}</div>
            {k.progress !== undefined && (
              <div className="h-1.5 rounded-full bg-white mt-2" role="progressbar" aria-valuenow={k.progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-1.5 rounded-full" style={{ width: `${k.progress}%`, background: t.fg }} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
