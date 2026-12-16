import { Image, Linking, Pressable, Text, View, type StyleProp, type TextStyle } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { linkify } from '@shared/mail'
import { colors } from '@shared/theme'
import type { SignatureImage } from '@shared/types'

/** Plain text with web addresses and emails turned into tappable links. */
export function LinkifiedText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      {linkify(text).map((part, i) => part.href
        ? <Text key={i} style={{ color: colors.link, textDecorationLine: 'underline' }} onPress={() => void Linking.openURL(part.href!)} accessibilityRole="link">{part.text}</Text>
        : part.text)}
    </Text>
  )
}

/** Signature pictures, each opening its link when tapped. */
export function SignatureImages({ images, onRemove }: { images: SignatureImage[]; onRemove?: (id: string) => void }) {
  if (!images.length) return null
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 }}>
      {images.map((img) => (
        <View key={img.id}>
          <Pressable disabled={!img.href} onPress={() => img.href && void Linking.openURL(img.href)} accessibilityRole={img.href ? 'link' : 'image'} accessibilityLabel={img.name}>
            <Image source={{ uri: img.src }} style={{ height: img.height, width: img.height * 2.5, maxWidth: 260 }} resizeMode="contain" />
          </Pressable>
          {onRemove && (
            <Pressable onPress={() => onRemove(img.id)} hitSlop={8} accessibilityLabel={`Remove ${img.name} from this email`}
              style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="x" size={11} color="#fff" />
            </Pressable>
          )}
        </View>
      ))}
    </View>
  )
}
