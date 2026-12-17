import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { EVENT_COLOURS, addDays, dayLabel, dayNumber, eventsOn, shortDay, weekOf } from '@shared/recruitment'
import type { CalendarEvent } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Button, Card } from '../../components/ui'
import { TasksCard } from './TasksCard'
import { can } from '@shared/permissions'
import { canOpen } from '../../config/navigation'
import { useUser } from '../../auth/session'
import { BookMeetingDialog } from '../sales/BookMeetingDialog'

export function CalendarPage() {
  const { state } = useRecruitment()
  const navigate = useNavigate()
  const { role } = useUser()
  const [booking, setBooking] = useState(false)
  const [day, setDay] = useState(TODAY)
  const week = weekOf(day)
  const openEvent = (e: CalendarEvent) => {
    if (e.interviewId && can(role, 'candidates.view')) navigate(`/interviews/${e.interviewId}`)
    const sales = e.links.find((l) => l.kind === 'lead' || l.kind === 'client')
    if (sales && canOpen(role, `/${sales.kind}s`)) navigate(`/${sales.kind}s/${sales.id}`)
  }
  const todays = eventsOn(state, day)

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Calendar & Tasks" subtitle="Synced with your Microsoft 365 calendar"
        actions={!can(role, 'candidates.view')
          ? <Button variant="primary" onClick={() => setBooking(true)}>Book a meeting</Button>
          : <Button variant="primary" onClick={() => navigate('/interviews?schedule=1')}>Schedule interview</Button>} />
      {booking && <BookMeetingDialog onClose={() => setBooking(false)} />}

      <div className="grid xl:grid-cols-[1fr_380px] gap-4 items-start">
        <Card className="min-w-0">
          <div className="flex items-center gap-2 px-5 pt-4 pb-3">
            <h2 className="text-[14px] font-semibold mr-auto whitespace-nowrap">
              <span className="hidden sm:inline">{dayLabel(week[0]!)} – {dayLabel(week[6]!)}</span>
              <span className="sm:hidden">{dayNumber(week[0]!)} – {dayLabel(week[6]!).slice(4)}</span>
            </h2>
            <Button onClick={() => setDay(TODAY)} disabled={week.includes(TODAY)}>Today</Button>
            <button type="button" aria-label="Previous week" onClick={() => setDay(addDays(day, -7))} className="w-9 h-9 grid place-items-center rounded-lg border border-[#E3E0DA] hover:bg-[#FBFAF8]"><ChevronLeft size={16} /></button>
            <button type="button" aria-label="Next week" onClick={() => setDay(addDays(day, 7))} className="w-9 h-9 grid place-items-center rounded-lg border border-[#E3E0DA] hover:bg-[#FBFAF8]"><ChevronRight size={16} /></button>
          </div>

          {/* Week grid on wide screens */}
          <div className="hidden lg:grid grid-cols-7 border-t border-[#ECEAE6]">
            {week.map((d) => (
              <div key={d} className="border-r border-[#F3F1ED] last:border-r-0 min-h-90 p-2">
                <div className={`flex items-baseline gap-1.5 px-1 pb-2 ${d === TODAY ? 'text-[#4F46E5]' : 'text-[#57554F]'}`}>
                  <span className="text-[11px] font-medium">{shortDay(d)}</span>
                  <span className={`text-[15px] font-semibold ${d === TODAY ? 'bg-[#4F46E5] text-white rounded-md px-1.5' : ''}`}>{dayNumber(d)}</span>
                </div>
                <div className="space-y-1.5">
                  {eventsOn(state, d).map((e) => (
                    <button key={e.id} type="button" onClick={() => openEvent(e)} disabled={!e.interviewId}
                      className="w-full text-left rounded-lg px-2 py-1.5 bg-[#FBFAF8] border-l-[3px] hover:bg-[#F3F1ED] disabled:hover:bg-[#FBFAF8] disabled:cursor-default"
                      style={{ borderLeftColor: EVENT_COLOURS[e.kind] }}>
                      <div className="text-[10.5px] text-[#8A877F]">{e.start}</div>
                      <div className="text-[12px] font-medium leading-tight line-clamp-2">{e.title}</div>
                      <div className="text-[11px] text-[#686661] truncate">{e.with}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Day strip and agenda on small screens */}
          <div className="lg:hidden">
            <div className="grid grid-cols-7 gap-1 px-3 pb-3">
              {week.map((d) => {
                const count = eventsOn(state, d).length
                return (
                  <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={d === day}
                    className={`rounded-xl py-2 flex flex-col items-center ${d === day ? 'bg-[#141413] text-white' : d === TODAY ? 'text-[#4F46E5]' : 'text-[#57554F]'}`}>
                    <span className="text-[10.5px]">{shortDay(d)}</span>
                    <span className="text-[15px] font-semibold">{dayNumber(d)}</span>
                    <span className={`w-1 h-1 rounded-full mt-0.5 ${count ? (d === day ? 'bg-white' : 'bg-[#4F46E5]') : 'bg-transparent'}`} />
                  </button>
                )
              })}
            </div>
            <div className="border-t border-[#ECEAE6] px-3 py-3">
              {todays.length === 0 ? <p className="text-center text-[13px] text-[#8A877F] py-6">Nothing booked on {dayLabel(day)}</p> : (
                <ul className="space-y-2">
                  {todays.map((e) => (
                    <li key={e.id}>
                      <button type="button" onClick={() => openEvent(e)} disabled={!e.interviewId}
                        className="w-full text-left flex gap-3 rounded-xl p-2.5 hover:bg-[#FBFAF8] disabled:hover:bg-transparent">
                        <div className="w-12 shrink-0 text-[12px] font-semibold">{e.start}<div className="text-[11px] font-normal text-[#8A877F]">{e.end}</div></div>
                        <span className="w-1 rounded-full" style={{ background: EVENT_COLOURS[e.kind] }} />
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium">{e.title}</div>
                          <div className="text-[12px] text-[#686661]">{e.with}</div>
                          {e.where && <div className="text-[11.5px] text-[#8A877F] flex items-center gap-1 mt-0.5"><MapPin size={11} />{e.where}</div>}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <TasksCard />
      </div>
    </div>
  )
}
