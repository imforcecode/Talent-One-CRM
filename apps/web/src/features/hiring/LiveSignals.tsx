import { useEffect, useRef } from 'react'
import { LIVE_SIGNALS } from '@shared/scout-data'
import { can } from '@shared/permissions'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { nowStamp } from '../../lib/id'

/** Demo stand-in for the server push: drops a newly found job post in every so often. */
const FIRST_AFTER_MS = 20_000
const THEN_EVERY_MS = 75_000

/**
 * Tells HR and Sales the moment the scout finds a company hiring: a toast in
 * the app, the bell, and a desktop notification when they allowed them.
 * In production the server pushes these; here the demo feeds LIVE_SIGNALS.
 */
export function LiveSignals() {
  const { state, dispatch } = useRecruitment()
  const role = useUser().role
  const toast = useToast()
  const next = useRef(0)
  const enabled = can(role, 'signals.view') && state.helpersOn['job-scout']
  const known = useRef(state.signals)
  useEffect(() => { known.current = state.signals }, [state.signals])

  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout>
    const drop = () => {
      const signal = LIVE_SIGNALS[next.current]
      if (!signal) return
      next.current += 1
      if (!known.current.some((s) => s.id === signal.id)) {
        dispatch({ type: 'signalArrived', signal, at: nowStamp() })
        const text = `${signal.urgent ? 'Urgent: ' : ''}${signal.company} is hiring ${signal.roles}`
        toast(text)
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
          new Notification('Company hiring', { body: `${text}. Found on ${signal.source}.`, tag: signal.id })
        }
      }
      timer = setTimeout(drop, THEN_EVERY_MS)
    }
    timer = setTimeout(drop, FIRST_AFTER_MS)
    return () => clearTimeout(timer)
  }, [enabled, dispatch, toast])

  return null
}
