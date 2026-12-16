import { useEffect } from 'react'
import { useRecruitment } from '../state/recruitment'
import { useToast } from '../components/Toast'
import { onCallResult } from './callBus'

/** Puts calls that finish in their own window into the call log. */
export function CallLogListener() {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  useEffect(() => onCallResult((result) => {
    dispatch({ type: 'recordCall', result })
    const who = (result.setup.name || result.setup.number).split(' · ')[0]
    toast(result.answered ? `Call with ${who} saved to Calls` : `${result.setup.direction === 'Incoming' ? 'Missed call from' : 'No answer from'} ${who}`)
  }), [dispatch, toast])
  return null
}
