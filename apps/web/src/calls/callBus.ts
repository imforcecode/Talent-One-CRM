// Opens calls in their own window and carries the result back to the CRM.
// In the desktop app (Tauri) a call gets a real native window; in a browser it
// gets a pop-up window. Either way the CRM stays free to use during the call.

import { callQuery, type CallResult, type CallSetup } from '@shared/dialler'

const CHANNEL = 'talentone-calls'
const EVENT = 'call-ended'

export const isDesktopApp = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/** Opens the call window. Returns false if the browser blocked the pop-up. */
export async function openCallWindow(setup: CallSetup): Promise<boolean> {
  const url = `/call?${callQuery(setup)}`
  const title = `${setup.direction === 'Incoming' ? 'Incoming call' : 'Call'} · ${setup.name || setup.number}`
  if (isDesktopApp()) {
    const { WebviewWindow } = await import('@tauri-apps/api/webviewWindow')
    const label = `call-${setup.id.replace(/[^a-zA-Z0-9_-]/g, '')}`
    const existing = await WebviewWindow.getByLabel(label)
    if (existing) { await existing.setFocus(); return true }
    new WebviewWindow(label, { url, title, width: 380, height: 660, resizable: false, alwaysOnTop: true, center: false })
    return true
  }
  const w = window.open(url, `call-${setup.id}`, 'popup=yes,width=380,height=660')
  if (!w) return false
  w.focus()
  return true
}

/** Called by the call window when the call ends. */
export async function publishResult(result: CallResult) {
  if (isDesktopApp()) {
    const { emit } = await import('@tauri-apps/api/event')
    await emit(EVENT, result)
    return
  }
  const ch = new BroadcastChannel(CHANNEL)
  ch.postMessage(result)
  ch.close()
}

/** The CRM listens for finished calls so they land in the call log. */
export function onCallResult(cb: (r: CallResult) => void): () => void {
  if (isDesktopApp()) {
    let stop: (() => void) | undefined
    let cancelled = false
    import('@tauri-apps/api/event').then(({ listen }) =>
      listen<CallResult>(EVENT, (e) => cb(e.payload)).then((un) => { if (cancelled) un(); else stop = un }))
    return () => { cancelled = true; stop?.() }
  }
  const ch = new BroadcastChannel(CHANNEL)
  ch.onmessage = (e: MessageEvent<CallResult>) => cb(e.data)
  return () => ch.close()
}

export async function closeThisWindow() {
  if (isDesktopApp()) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window')
    await getCurrentWindow().close()
  } else {
    window.close()
  }
}
