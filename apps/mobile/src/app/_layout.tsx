import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { colors } from '@shared/theme'
import { RecruitmentProvider } from '../state/recruitment'
import { ToastProvider } from '../components/Toast'

export default function RootLayout() {
  return (
    <RecruitmentProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.canvas },
            headerStyle: { backgroundColor: colors.canvas },
            headerShadowVisible: false,
            headerTintColor: colors.ink,
            headerTitleStyle: { fontWeight: '600', fontSize: 16 },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="candidate/[id]" options={{ headerShown: true, title: 'Candidate' }} />
          <Stack.Screen name="jobs" options={{ headerShown: true, title: 'Jobs' }} />
          <Stack.Screen name="job/[id]" options={{ headerShown: true, title: 'Job' }} />
          <Stack.Screen name="calendar" options={{ headerShown: true, title: 'Calendar & Tasks' }} />
        </Stack>
      </ToastProvider>
    </RecruitmentProvider>
  )
}
