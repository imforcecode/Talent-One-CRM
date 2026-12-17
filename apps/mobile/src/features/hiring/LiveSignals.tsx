import { useEffect, useRef } from 'react'
import { LIVE_SIGNALS } from '@shared/scout-data'
import { can } from '@shared/permissions'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { useSession } from '../../auth/session'
import { nowStamp } from '../sales/ids'

const FIRST_AFTER_MS = 20_000
const THEN_EVERY_MS = 75_000

/**
 * Demo stand-in for push notifications: drops a newly found job post in every
 * so often and shows a banner. In production the server sends a push
 * notification (expo-notifications), so it arrives even when the app is closed.
 */
export function LiveSignals() {
  const { state, dispatch } = useRecruitment()
  const role = useSession().user?.role
  const toast = useToast()
  const next = useRef(0)
  const known = useRef(state.signals)
  useEffect(() => { known.current = state.signals }, [state.signals])
  const enabled = can(role, 'signals.view') && state.helpersOn['job-scout']

  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout>
    const drop = () => {
      const signal = LIVE_SIGNALS[next.current]
      if (!signal) return
      next.current += 1
      if (!known.current.some((s) => s.id === signal.id)) {
        dispatch({ type: 'signalArrived', signal, at: nowStamp() })
        toast(`${signal.urgent ? 'Urgent: ' : ''}${signal.company} is hiring ${signal.roles}`)
      }
      timer = setTimeout(drop, THEN_EVERY_MS)
    }
    timer = setTimeout(drop, FIRST_AFTER_MS)
    return () => clearTimeout(timer)
  }, [enabled, dispatch, toast])
  return null
}
