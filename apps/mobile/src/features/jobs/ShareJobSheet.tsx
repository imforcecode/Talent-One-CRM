import { useState } from 'react'
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { jobPostText, jobUrl, shareLink } from '@shared/jobs'
import { colors } from '@shared/theme'
import type { Job, SocialNetwork } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Button, styles as ui } from '../../components/ui'
import { TextBox, fields } from '../../components/kit'
import { nowStamp } from '../sales/ids'

const DIRECT: { network: SocialNetwork; label: string; mark: string }[] = [
  { network: 'WhatsApp', label: 'WhatsApp', mark: 'W' },
  { network: 'LinkedIn', label: 'LinkedIn', mark: 'in' },
  { network: 'Facebook', label: 'Facebook', mark: 'f' },
  { network: 'X', label: 'X', mark: 'X' },
  { network: 'Email', label: 'Email', mark: '@' },
]

export function ShareJobSheet({ job, visible, onClose }: { job: Job; visible: boolean; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [text, setText] = useState(() => jobPostText(job, 'WhatsApp'))
  const log = (network: SocialNetwork) => dispatch({ type: 'logJobShare', jobId: job.id, network, by: user.role, byName: user.name, at: nowStamp() })

  /** The phone's own share sheet: every installed app, LinkedIn and Facebook included, gets the full text. */
  async function shareAnywhere() {
    try {
      const r = await Share.share({ message: text, url: jobUrl(job), title: job.title })
      if (r.action === Share.sharedAction) { log('Link'); toast('Shared') }
    } catch {
      toast('Sharing isn’t available here')
    }
  }

  async function open(network: SocialNetwork) {
    const url = shareLink(job, network, network === 'X' ? jobPostText(job, 'X') : text)
    try {
      await Linking.openURL(url)
      log(network)
    } catch {
      toast(`Couldn’t open ${network}`)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={() => setText(jobPostText(job, 'WhatsApp'))}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <View style={{ width: 44 }} />
          <Text style={ui.title}>Share job post</Text>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Done</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
          <View>
            <Text style={fields.label}>Post text</Text>
            <TextBox value={text} onChangeText={setText} style={{ minHeight: 200 }} accessibilityLabel="Post text" />
          </View>
          <Button label="Share…" variant="primary" icon={<Feather name="share" size={15} color="#fff" />} onPress={shareAnywhere} />
          <Text style={ui.subtitle}>Opens your phone's share menu, with this text, for LinkedIn, Facebook, Instagram or any app you have.</Text>
          <Text style={[fields.label, { marginTop: 6 }]}>Or open one directly</Text>
          <View style={s.grid}>
            {DIRECT.map((d) => (
              <Pressable key={d.network} onPress={() => open(d.network)} style={({ pressed }) => [s.tile, pressed && { backgroundColor: colors.surfaceMuted }]} accessibilityLabel={`Share on ${d.label}`}>
                <View style={s.mark}><Text style={s.markText}>{d.mark}</Text></View>
                <Text style={s.tileText}>{d.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={ui.subtitle}>LinkedIn and Facebook open with the link only; use Share… to include the text.{job.confidential ? ' The client’s name is hidden in this post.' : ''}</Text>
          <Text style={[ui.subtitle, { color: colors.textMuted }]} selectable>{jobUrl(job)}</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border },
  mark: { width: 30, height: 30, borderRadius: 8, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  tileText: { fontSize: 12.5, fontWeight: '600', color: colors.text },
})
