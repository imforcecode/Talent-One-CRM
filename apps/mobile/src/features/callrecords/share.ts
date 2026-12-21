// Export and print on the phone: a CSV goes to the share sheet (email, Teams,
// OneDrive, Files), the report goes to the system print dialog or is saved
// as a PDF and shared. On the web preview the browser does both.

import { Platform } from 'react-native'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { File, Paths } from 'expo-file-system'

export async function shareCsv(csv: string, fileName: string) {
  if (Platform.OS === 'web') {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = fileName
    a.click()
    return
  }
  const file = new File(Paths.cache, fileName)
  if (file.exists) file.delete()
  file.create()
  file.write(csv)
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Export call records' })
}

export async function printReport(html: string) {
  await Print.printAsync({ html, orientation: Print.Orientation.landscape })
}

export async function sharePdf(html: string) {
  const { uri } = await Print.printToFileAsync({ html, width: 842, height: 595 })
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share call records PDF' })
}
