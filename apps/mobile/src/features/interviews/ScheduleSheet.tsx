import { useState } from 'react'
import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { TODAY } from '@shared/comms-data'
import { INTERVIEW_MODES, addDays, bookableApplications, clashText, clashesAt, dayLabel, firstFreeStart, relativeDay } from '@shared/recruitment'
import { colors } from '@shared/theme'
import type { InterviewMode } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Avatar, styles as ui } from '../../components/ui'
import { ChipRow, fields } from '../../components/kit'

const DAYS = Array.from({ length: 10 }, (_, i) => addDays(TODAY, i))
const TIMES = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'] as const
const LENGTHS = ['30', '45', '60', '90'] as const

export function ScheduleSheet({ visible, onClose, onBooked }: { visible: boolean; onClose: () => void; onBooked: (id: string) => void }) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const options = bookableApplications(state)
  const [appId, setAppId] = useState(options[0]?.application.id ?? '')
  const [date, setDate] = useState(TODAY)
  const [start, setStart] = useState<(typeof TIMES)[number]>(() => firstFreeStart(state, TODAY, 60, TIMES))
  const [length, setLength] = useState<(typeof LENGTHS)[number]>('60')
  const [mode, setMode] = useState<InterviewMode>('Teams')
  const picked = options.find((o) => o.application.id === appId)
  const where = mode === 'Teams' ? 'Microsoft Teams' : mode === 'Phone' ? (picked?.candidate.phone ?? 'Phone') : `${picked?.job.client ?? ''}, ${picked?.job.location ?? ''}`

  const clashes = clashesAt(state, date, start, Number(length))

  function book() {
    if (!picked) return
    const id = `iv-${Date.now()}`
    dispatch({ type: 'scheduleInterview', id, interview: { applicationId: appId, date, start, length: Number(length), mode, where, interviewers: ['Sne Magubane'] } })
    toast(`Booked ${picked.candidate.name.split(' ')[0]}, ${dayLabel(date)} at ${start}`)
    onClose()
    onBooked(id)
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <View style={fields.sheetHeader}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={ui.link}>Cancel</Text></Pressable>
          <Text style={ui.title}>Schedule interview</Text>
          <Pressable onPress={book} hitSlop={10} disabled={!picked}><Text style={[ui.link, !picked && { color: colors.placeholder }]}>{clashes.length ? 'Book anyway' : 'Book'}</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
          <Text style={fields.label}>Candidate and job</Text>
          <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 14, overflow: 'hidden' }}>
            {options.map(({ application, candidate, job }, i) => {
              const on = application.id === appId
              return (
                <Pressable key={application.id} onPress={() => setAppId(application.id)}
                  style={[ui.row, i > 0 && ui.rowDivider, on && { backgroundColor: colors.accentSoft }]} accessibilityState={{ selected: on }}>
                  <Avatar initials={candidate.initials} color={candidate.color} size={30} />
                  <View style={{ flex: 1 }}>
                    <Text style={ui.title}>{candidate.name}</Text>
                    <Text style={ui.subtitle} numberOfLines={1}>{job.title} · {job.client}</Text>
                  </View>
                  {on && <Text style={{ color: colors.accent, fontWeight: '700' }}>✓</Text>}
                </Pressable>
              )
            })}
          </View>
          <Text style={[fields.label, { marginTop: 8 }]}>Day</Text>
          <ChipRow options={DAYS} value={date} onChange={setDate} label={(d) => relativeDay(d, TODAY)} />
          <Text style={fields.label}>Start</Text>
          <ChipRow options={TIMES} value={start} onChange={setStart} />
          <Text style={fields.label}>Length</Text>
          <ChipRow options={LENGTHS} value={length} onChange={setLength} label={(l) => `${l} min`} />
          {clashes.length > 0 && (
            <View accessibilityRole="alert" style={{ backgroundColor: '#FFF7ED', borderRadius: 12, padding: 12 }}>
              <Text style={{ fontSize: 13, color: '#9A3412' }}>You already have something at this time: {clashes.map(clashText).join('; ')}. Pick another time, or book it anyway.</Text>
            </View>
          )}
          <Text style={fields.label}>How</Text>
          <ChipRow options={INTERVIEW_MODES} value={mode} onChange={setMode} />
          <Text style={ui.subtitle}>Where: {where}. The candidate gets a calendar invite and moves to Interview on the board.</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
