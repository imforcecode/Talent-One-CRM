import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Feather } from '@expo/vector-icons'
import { TODAY } from '@shared/comms-data'
import { AUTO_RECORD, KEYPAD, RECORDING_NOTICE, findContact, formatNumber, sampleIncoming, type CallResult, type CallSetup } from '@shared/dialler'
import { clock, phoneBookFor } from '@shared/recruitment'
import { useRecruitment } from '../state/recruitment'
import { useToast } from '../components/Toast'
import { LIMITS } from '@shared/limits'

type Phase = 'ringing' | 'dialling' | 'connected' | 'ended'

interface CallApi {
  /** Start an outgoing call. Name is looked up from the phone book when left out. */
  dial: (number: string, name?: string) => void
  /** Show a sample incoming call, until the phone system sends real ones. */
  testIncoming: () => void
  busy: boolean
}

const CallContext = createContext<CallApi>({ dial: () => {}, testIncoming: () => {}, busy: false })
export const useCall = () => useContext(CallContext)

const nowStamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`

/**
 * Runs calls on the phone as a floating screen above the app. Minimise it and
 * a bar stays at the top, so the recruiter can keep using the CRM mid-call.
 * Audio comes from the phone system once it's connected; for now it's simulated.
 */
export function CallProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [call, setCall] = useState<CallSetup | null>(null)

  const start = useCallback((setup: CallSetup) => {
    if (call) { toast('Finish the current call first'); return }
    setCall(setup)
  }, [call, toast])

  const dial = useCallback((number: string, name?: string) => {
    const contact = findContact(number, phoneBookFor(state))
    start({ id: `call-${Date.now()}`, direction: 'Outgoing', name: name ?? contact?.name ?? '', number })
  }, [start, state])

  const testIncoming = useCallback(() => start(sampleIncoming()), [start])

  return (
    <CallContext.Provider value={{ dial, testIncoming, busy: !!call }}>
      {children}
      {call && (
        <CallSheet key={call.id} setup={call}
          onLogged={(result) => {
            dispatch({ type: 'recordCall', result })
            toast(result.answered ? 'Call saved to Calls' : result.setup.direction === 'Incoming' ? 'Missed call saved to Calls' : 'Call saved to Calls')
          }}
          onClose={() => setCall(null)} />
      )}
    </CallContext.Provider>
  )
}

function CallSheet({ setup, onLogged, onClose }: { setup: CallSetup; onLogged: (r: CallResult) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets()
  const [phase, setPhase] = useState<Phase>(setup.direction === 'Incoming' ? 'ringing' : 'dialling')
  const [minimised, setMinimised] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [muted, setMuted] = useState(false)
  const [held, setHeld] = useState(false)
  const [speaker, setSpeaker] = useState(false)
  const [recording, setRecording] = useState(AUTO_RECORD)
  const [keypad, setKeypad] = useState(false)
  const [tones, setTones] = useState('')
  const [notes, setNotes] = useState('')
  const logged = useRef(false)

  useEffect(() => {
    if (phase !== 'dialling') return
    const t = setTimeout(() => setPhase('connected'), 2500)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'connected') return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  function end() {
    if (logged.current) return
    logged.current = true
    onLogged({ setup, answered: phase === 'connected', duration: seconds, notes, recorded: recording, at: nowStamp() })
    setPhase('ended')
    setMinimised(false)
  }

  const { state } = useRecruitment()
  const contact = findContact(setup.number, phoneBookFor(state))
  const full = setup.name || contact?.name || formatNumber(setup.number)
  const [name, company] = full.split(' · ')
  const sub = company ?? contact?.detail ?? ''
  const status = phase === 'ringing' ? 'Incoming call' : phase === 'dialling' ? 'Calling…'
    : phase === 'ended' ? `Call ended · ${clock(seconds)}` : held ? `On hold · ${clock(seconds)}` : clock(seconds)
  const initials = (name ?? '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || '#'

  if (minimised) {
    return (
      <Pressable onPress={() => setMinimised(false)} accessibilityRole="button" accessibilityLabel={`Return to call with ${name}`}
        style={[s.pill, { top: insets.top + 6 }]}>
        <View style={s.pillDot} />
        <Text style={s.pillText} numberOfLines={1}>{name}</Text>
        <Text style={s.pillTime}>{status}</Text>
        <Pressable onPress={end} hitSlop={8} accessibilityLabel="End call" style={s.pillEnd}>
          <Feather name="phone-off" size={14} color="#fff" />
        </Pressable>
      </Pressable>
    )
  }

  return (
    <View style={[StyleSheet.absoluteFill, s.sheet, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]} accessibilityViewIsModal>
      <View style={s.topRow}>
        {phase !== 'ended' ? (
          <Pressable onPress={() => setMinimised(true)} hitSlop={10} style={s.minimise} accessibilityLabel="Minimise call and keep using the app">
            <Feather name="chevron-down" size={18} color="#fff" />
            <Text style={s.minimiseText}>Keep browsing</Text>
          </Pressable>
        ) : <View />}
      </View>

      <View style={{ alignItems: 'center', paddingHorizontal: 24, flex: 1 }}>
        <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
        <Text style={s.name}>{name}</Text>
        {!!sub && <Text style={s.muted}>{sub}</Text>}
        {full !== formatNumber(setup.number) && <Text style={s.muted}>{formatNumber(setup.number)}</Text>}
        <Text style={s.status} accessibilityLiveRegion="polite">{status}</Text>
        {phase === 'connected' && <Text style={recording ? s.rec : s.muted}>{recording ? '● Recording to CRM storage' : 'Recording stopped'}</Text>}
        {phase === 'connected' && recording && seconds < 6 && <Text style={[s.muted, { fontSize: 11, maxWidth: 260 }]}>{RECORDING_NOTICE}</Text>}
        {!!tones && <Text style={[s.muted, { letterSpacing: 3 }]}>{tones}</Text>}

        {phase === 'connected' && (keypad ? (
          <View style={s.keys}>
            {KEYPAD.map((k) => (
              <Pressable key={k.key} onPress={() => setTones((t) => (t + k.key).slice(-16))} style={({ pressed }) => [s.key, pressed && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                <Text style={s.keyText}>{k.key}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setKeypad(false)} style={{ width: '100%', alignItems: 'center', paddingTop: 4 }}>
              <Text style={s.muted}>Hide keypad</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.controls}>
            <Control icon={muted ? 'mic-off' : 'mic'} label={muted ? 'Unmute' : 'Mute'} on={muted} onPress={() => setMuted(!muted)} />
            <Control icon={held ? 'play' : 'pause'} label={held ? 'Resume' : 'Hold'} on={held} onPress={() => setHeld(!held)} />
            <Control icon="volume-2" label="Speaker" on={speaker} onPress={() => setSpeaker(!speaker)} />
            <Control icon="grid" label="Keypad" onPress={() => setKeypad(true)} />
            <Control icon="disc" label={recording ? 'Stop rec' : 'Resume rec'} on={recording} onPress={() => setRecording(!recording)} />
            <Control icon="chevron-down" label="Browse" onPress={() => setMinimised(true)} />
          </View>
        ))}

        {(phase === 'connected' || phase === 'ended') && !keypad && (
          <TextInput maxLength={LIMITS.message} value={notes} onChangeText={setNotes} editable={phase !== 'ended'} multiline
            placeholder="Notes for the call log" placeholderTextColor="rgba(255,255,255,0.4)" style={s.notes} accessibilityLabel="Call notes" />
        )}
      </View>

      <View style={s.bottom}>
        {phase === 'ringing' && <>
          <Round label="Decline" color="#DC2626" icon="phone-off" onPress={end} />
          <Round label="Answer" color="#16A34A" icon="phone" onPress={() => setPhase('connected')} />
        </>}
        {(phase === 'dialling' || phase === 'connected') && <Round label="End call" color="#DC2626" icon="phone-off" onPress={end} />}
        {phase === 'ended' && (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Text style={s.muted}>Saved to Calls.</Text>
            <Pressable onPress={onClose} style={s.done}><Text style={s.doneText}>Done</Text></Pressable>
          </View>
        )}
      </View>
    </View>
  )
}

function Control({ icon, label, on, onPress }: { icon: React.ComponentProps<typeof Feather>['name']; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={s.control} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <View style={[s.controlCircle, on && { backgroundColor: '#fff' }]}>
        <Feather name={icon} size={20} color={on ? '#141413' : '#fff'} />
      </View>
      <Text style={s.controlLabel}>{label}</Text>
    </Pressable>
  )
}

function Round({ label, color, icon, onPress }: { label: string; color: string; icon: React.ComponentProps<typeof Feather>['name']; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', gap: 6 }} accessibilityRole="button" accessibilityLabel={label}>
      <View style={[s.round, { backgroundColor: color }]}><Feather name={icon} size={26} color="#fff" /></View>
      <Text style={s.controlLabel}>{label}</Text>
    </Pressable>
  )
}

const s = StyleSheet.create({
  sheet: { backgroundColor: '#141413', zIndex: 100, elevation: 100 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, height: 36 },
  minimise: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  minimiseText: { color: '#fff', fontSize: 12.5, fontWeight: '500' },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#2A2A28', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '600' },
  name: { color: '#fff', fontSize: 22, fontWeight: '600', marginTop: 14, textAlign: 'center' },
  muted: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 2, textAlign: 'center' },
  status: { color: '#fff', fontSize: 15, fontWeight: '500', marginTop: 10, fontVariant: ['tabular-nums'] },
  rec: { color: '#F87171', fontSize: 11.5, marginTop: 4 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 24, rowGap: 16, width: 300 },
  control: { width: 100, alignItems: 'center', gap: 6 },
  controlCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  controlLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 11.5 },
  keys: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: 240, marginTop: 20 },
  key: { width: 64, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  keyText: { color: '#fff', fontSize: 20, fontWeight: '600' },
  notes: { marginTop: 20, alignSelf: 'stretch', minHeight: 72, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', padding: 12, fontSize: 13.5, textAlignVertical: 'top' },
  bottom: { flexDirection: 'row', justifyContent: 'center', gap: 56, paddingTop: 12 },
  round: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 32, paddingVertical: 12 },
  doneText: { color: '#141413', fontSize: 14, fontWeight: '600' },
  pill: {
    position: 'absolute', left: 12, right: 12, zIndex: 100, elevation: 100,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#15803D', borderRadius: 22, paddingLeft: 14, paddingRight: 6, height: 44,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
  },
  pillDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#BBF7D0' },
  pillText: { color: '#fff', fontSize: 13.5, fontWeight: '600', flex: 1 },
  pillTime: { color: '#fff', fontSize: 13, fontVariant: ['tabular-nums'] },
  pillEnd: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#DC2626', alignItems: 'center', justifyContent: 'center' },
})
