import { useCallback } from 'react'
import { useToast } from '../components/Toast'
import { newId } from '../lib/id'
import { openCallWindow } from './callBus'

/** Starts a call in its own window. */
export function useDial() {
  const toast = useToast()
  return useCallback(async (number: string, name = '', direction: 'Outgoing' | 'Incoming' = 'Outgoing') => {
    const ok = await openCallWindow({ id: newId('call'), direction, name, number })
    if (!ok) toast('Allow pop-ups for Talent One so calls can open in their own window')
  }, [toast])
}
