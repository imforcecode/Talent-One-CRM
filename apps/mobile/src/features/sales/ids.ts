import { TODAY } from '@shared/comms-data'
import { relativeDay } from '@shared/recruitment'

export const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`
export const nowStamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`

/** "2026-12-16T10:45" → "Today 10:45" */
export function activityWhen(at: string): string {
  return `${relativeDay(at.slice(0, 10), TODAY)} ${at.slice(11, 16)}`
}
