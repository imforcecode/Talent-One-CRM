import { currentUser } from '../config/currentUser'

const STATS = [
  { label: 'New CVs this week', value: '48', note: '+12% vs last week', color: '#1D4ED8', bg: '#EEF4FF' },
  { label: 'Awaiting your reply', value: '7', note: '3 drafts ready to send', color: '#4D7C0F', bg: '#F3F9E8' },
  { label: 'Shortlists with clients', value: '5', note: '2 over 48h without feedback', color: '#6D28D9', bg: '#F3EFFF' },
  { label: 'Placements · December', value: '5 / 8', note: '62% of monthly goal', color: '#0F766E', bg: '#EAF8F2' },
]

export function Dashboard() {
  const firstName = currentUser.name.split(' ')[0]
  const today = new Date().toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div>
      <h1 className="text-[26px] font-bold tracking-tight">Good afternoon, {firstName}</h1>
      <p className="text-[13px] text-[#686661] mt-0.5">{today}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl p-4 border border-[#ECEAE6]"
            style={{ background: `linear-gradient(135deg, ${s.bg}, #fff)` }}
          >
            <div className="text-[12px] font-medium" style={{ color: s.color }}>{s.label}</div>
            <div className="text-[28px] font-bold tracking-tight mt-1">{s.value}</div>
            <div className="text-[11.5px] text-[#686661]">{s.note}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
