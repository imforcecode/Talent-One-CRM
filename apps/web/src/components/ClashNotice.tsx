import { CalendarClock } from 'lucide-react'
import { clashText } from '@shared/recruitment'
import type { CalendarEvent } from '@shared/types'

/** Shown in booking forms when the chosen time overlaps something in the calendar. */
export function ClashNotice({ clashes }: { clashes: CalendarEvent[] }) {
  if (clashes.length === 0) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl bg-[#FFF7ED] text-[#9A3412] px-3 py-2 text-[12.5px]">
      <CalendarClock size={15} className="mt-0.5 shrink-0" />
      <span>You already have something at this time: {clashes.map(clashText).join('; ')}. Pick another time, or book it anyway.</span>
    </div>
  )
}
