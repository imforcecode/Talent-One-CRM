/**
 * Prints a complete HTML page through a hidden frame, so the printout has its
 * own layout (A4 landscape, no menus) and the CRM stays as it is. Works in the
 * browser and in the desktop app's window.
 */
export function printHtml(html: string) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(frame)
  const doc = frame.contentDocument!
  doc.open()
  doc.write(html)
  doc.close()
  const w = frame.contentWindow!
  const done = () => setTimeout(() => frame.remove(), 1000)
  w.addEventListener('afterprint', done, { once: true })
  // Give the frame a moment to lay out before the print dialog opens.
  setTimeout(() => { w.focus(); w.print(); setTimeout(done, 60_000) }, 150)
}

/** Saves text as a file the person downloads. */
export function downloadText(text: string, fileName: string, type = 'text/csv;charset=utf-8') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = fileName
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
