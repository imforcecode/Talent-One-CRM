import { isDesktopApp } from '../calls/callBus'

/**
 * Open a web or mailto: link outside the CRM: a new browser tab on the web,
 * the system browser or mail app on desktop (Tauri's webview can't open tabs).
 */
export async function openExternal(url: string): Promise<void> {
  if (isDesktopApp()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    await openUrl(url)
    return
  }
  if (url.startsWith('mailto:')) window.location.href = url
  else window.open(url, '_blank', 'noopener,noreferrer')
}
