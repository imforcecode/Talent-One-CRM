import { useState } from 'react'
import { Image, Pressable, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { MAX_SIGNATURE_IMAGE_BYTES, fileSize, normalizeUrl, signatureText } from '@shared/mail'
import type { AccountSettings } from '@shared/recruitment'
import type { SignatureImage, SignatureLink } from '@shared/types'
import { colors } from '@shared/theme'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card, styles as ui } from '../../components/ui'
import { TextBox, fields } from '../../components/kit'
import { LinkifiedText, SignatureImages } from '../../components/RichText'
import { LIMITS } from '@shared/limits'

type Sig = Pick<AccountSettings, 'signature' | 'signatureLinks' | 'signatureImages'>

/** Email signature on the phone: text, links and pictures from the photo library. */
export function SignatureEditor() {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const saved: Sig = { signature: state.account.signature, signatureLinks: state.account.signatureLinks, signatureImages: state.account.signatureImages }
  const [sig, setSig] = useState<Sig>(saved)
  const [error, setError] = useState('')
  const changed = JSON.stringify(sig) !== JSON.stringify(saved)
  const setLinks = (links: SignatureLink[]) => setSig({ ...sig, signatureLinks: links })
  const setImages = (images: SignatureImage[]) => setSig({ ...sig, signatureImages: images })

  async function pick() {
    setError('')
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.8 })
    if (res.canceled) return
    const a = res.assets[0]
    if (!a?.base64) return
    const bytes = a.fileSize ?? Math.round(a.base64.length * 0.75)
    if (bytes > MAX_SIGNATURE_IMAGE_BYTES) { setError(`That picture is ${fileSize(bytes)}. Pictures must be under 1 MB.`); return }
    const img: SignatureImage = { id: `img-${Date.now()}`, name: a.fileName ?? 'Picture', src: `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}`, height: 48 }
    setSig((s) => ({ ...s, signatureImages: [...s.signatureImages, img] }))
  }

  function save() {
    const clean: Sig = {
      signature: sig.signature,
      signatureLinks: sig.signatureLinks.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: normalizeUrl(l.url) })),
      signatureImages: sig.signatureImages.map((i) => ({ ...i, href: i.href?.trim() ? normalizeUrl(i.href) : undefined })),
    }
    setSig(clean)
    dispatch({ type: 'updateAccount', changes: clean })
    toast('Signature saved')
  }

  return (
    <View style={{ gap: 14 }}>
      <TextBox value={sig.signature} onChangeText={(t) => setSig({ ...sig, signature: t })} accessibilityLabel="Email signature" style={{ minHeight: 100 }} />

      <View>
        <Row title="Links" action="Add link" onAction={() => setLinks([...sig.signatureLinks, { label: '', url: '' }])} />
        {sig.signatureLinks.length === 0 && <Text style={ui.subtitle}>Your LinkedIn, the company website or a booking page.</Text>}
        {sig.signatureLinks.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <TextInput maxLength={LIMITS.short} value={l.label} onChangeText={(t) => setLinks(sig.signatureLinks.map((x, j) => j === i ? { ...x, label: t } : x))}
                placeholder="Label, e.g. LinkedIn" placeholderTextColor={colors.placeholder} style={[fields.input, { height: 40 }]} accessibilityLabel={`Link ${i + 1} label`} />
              <TextInput maxLength={LIMITS.url} value={l.url} onChangeText={(t) => setLinks(sig.signatureLinks.map((x, j) => j === i ? { ...x, url: t } : x))}
                placeholder="Paste a web address" placeholderTextColor={colors.placeholder} autoCapitalize="none" autoCorrect={false} keyboardType="url"
                style={[fields.input, { height: 40 }]} accessibilityLabel={`Link ${i + 1} address`} />
            </View>
            <Pressable onPress={() => setLinks(sig.signatureLinks.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={`Remove link ${i + 1}`} style={{ justifyContent: 'center', padding: 6 }}>
              <Feather name="trash-2" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
      </View>

      <View>
        <Row title="Pictures" action="Add picture" onAction={() => void pick()} />
        {sig.signatureImages.length === 0 && <Text style={ui.subtitle}>A company logo, your photo or a badge, under 1 MB.</Text>}
        {!!error && <Text style={{ color: '#B91C1C', fontSize: 12.5, marginTop: 4 }} accessibilityRole="alert">{error}</Text>}
        {sig.signatureImages.map((img) => (
          <Card key={img.id} style={{ padding: 10, marginTop: 8, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image source={{ uri: img.src }} style={{ width: 64, height: 40 }} resizeMode="contain" />
              <Text style={[ui.title, { flex: 1 }]} numberOfLines={1}>{img.name}</Text>
              <Pressable onPress={() => setImages(sig.signatureImages.filter((x) => x.id !== img.id))} hitSlop={8} accessibilityLabel={`Remove ${img.name}`}>
                <Feather name="trash-2" size={16} color={colors.textMuted} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={ui.subtitle}>Size</Text>
              {[32, 48, 72, 96].map((h) => (
                <Pressable key={h} onPress={() => setImages(sig.signatureImages.map((x) => x.id === img.id ? { ...x, height: h } : x))}
                  style={{ paddingHorizontal: 10, height: 28, borderRadius: 8, justifyContent: 'center', borderWidth: 1, borderColor: img.height === h ? colors.ink : colors.borderStrong, backgroundColor: img.height === h ? colors.ink : colors.surface }}>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: img.height === h ? '#fff' : colors.text }}>{h === 32 ? 'S' : h === 48 ? 'M' : h === 72 ? 'L' : 'XL'}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput maxLength={LIMITS.url} value={img.href ?? ''} onChangeText={(t) => setImages(sig.signatureImages.map((x) => x.id === img.id ? { ...x, href: t } : x))}
              placeholder="Link when tapped (optional)" placeholderTextColor={colors.placeholder} autoCapitalize="none" keyboardType="url"
              style={[fields.input, { height: 38, fontSize: 13 }]} accessibilityLabel={`${img.name} link`} />
          </Card>
        ))}
      </View>

      <View>
        <Text style={[fields.label]}>Preview</Text>
        <Card style={{ padding: 14, gap: 10, backgroundColor: colors.surfaceMuted }}>
          <LinkifiedText text={signatureText({ text: sig.signature, links: sig.signatureLinks.map((l) => ({ ...l, url: l.url && normalizeUrl(l.url) })), images: [] }) || 'No signature'}
            style={{ fontSize: 13.5, lineHeight: 20, color: colors.text }} />
          <SignatureImages images={sig.signatureImages} />
        </Card>
      </View>

      <Button label="Save signature" variant="primary" disabled={!changed} style={{ opacity: changed ? 1 : 0.4 }} onPress={save} />
    </View>
  )
}

function Row({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>{title}</Text>
      <Pressable onPress={onAction} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Feather name="plus" size={14} color={colors.link} />
        <Text style={ui.link}>{action}</Text>
      </Pressable>
    </View>
  )
}
