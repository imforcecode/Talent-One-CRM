import { TODAY } from '@shared/comms-data'

/** A unique id for a new record, until the server hands them out. */
export const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`

/** "2026-12-16T18:33": the demo's today with the current clock time. */
export const nowStamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`
