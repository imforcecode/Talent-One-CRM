import * as DocumentPicker from 'expo-document-picker'
import { cvProblem } from '@shared/recruitment'

const TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']

/** Lets the person choose a CV. Returns null when they cancel, or a problem when the file can't be used. */
export async function pickCv(): Promise<{ name: string; size: number } | { problem: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: TYPES, copyToCacheDirectory: true })
  const file = res.canceled ? undefined : res.assets[0]
  if (!file) return null
  // Some phones don't report a size. The server checks it again on upload.
  const size = file.size ?? 1
  const problem = cvProblem(file.name, size)
  return problem ? { problem } : { name: file.name, size }
}
