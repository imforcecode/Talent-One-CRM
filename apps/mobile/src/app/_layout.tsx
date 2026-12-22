import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { colors } from '@shared/theme'
import { RecruitmentProvider } from '../state/recruitment'
import { ToastProvider } from '../components/Toast'
import { CallProvider } from '../calls/CallProvider'
import { SessionProvider, SignInGate } from '../auth/session'
import { LiveSignals } from '../features/hiring/LiveSignals'

export default function RootLayout() {
  return (
    <SessionProvider>
    <RecruitmentProvider>
      <ToastProvider>
        <CallProvider>
        <StatusBar style="dark" />
        <SignInGate />
        <LiveSignals />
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
          <Stack.Screen name="signin" options={{ animation: 'fade' }} />
          <Stack.Screen name="account" options={{ headerShown: true, title: 'My account' }} />
          <Stack.Screen name="notifications" options={{ headerShown: true, title: 'Notifications' }} />
          <Stack.Screen name="search" options={{ headerShown: true, title: 'Search' }} />
          <Stack.Screen name="candidate/[id]" options={{ headerShown: true, title: 'Candidate' }} />
          <Stack.Screen name="jobs" options={{ headerShown: true, title: 'Jobs' }} />
          <Stack.Screen name="job/[id]" options={{ headerShown: true, title: 'Job' }} />
          <Stack.Screen name="calendar" options={{ headerShown: true, title: 'Calendar & Tasks' }} />
          <Stack.Screen name="message/[id]" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="compose" options={{ headerShown: true, title: 'New email', presentation: 'modal' }} />
          <Stack.Screen name="interviews" options={{ headerShown: true, title: 'Interviews' }} />
          <Stack.Screen name="interview/[id]" options={{ headerShown: true, title: 'Interview' }} />
          <Stack.Screen name="calls" options={{ headerShown: true, title: 'Calls' }} />
          <Stack.Screen name="dialler" options={{ headerShown: true, title: 'Dialler' }} />
          <Stack.Screen name="call/[id]" options={{ headerShown: true, title: 'Call' }} />
          <Stack.Screen name="helpers" options={{ headerShown: true, title: 'Smart Helpers' }} />
          <Stack.Screen name="leaderboard" options={{ headerShown: true, title: 'Leaderboard' }} />
          <Stack.Screen name="lead/[id]" options={{ headerShown: true, title: 'Lead' }} />
          <Stack.Screen name="client/[id]" options={{ headerShown: true, title: 'Client' }} />
          <Stack.Screen name="signal/[id]" options={{ headerShown: true, title: 'Company hiring' }} />
          <Stack.Screen name="proposals" options={{ headerShown: true, title: 'SLA proposals' }} />
          <Stack.Screen name="reports" options={{ headerShown: true, title: 'Reports' }} />
          <Stack.Screen name="call-records" options={{ headerShown: true, title: 'Call records' }} />
          <Stack.Screen name="campaigns" options={{ headerShown: true, title: 'Campaigns' }} />
          <Stack.Screen name="security" options={{ headerShown: true, title: 'Security' }} />
          <Stack.Screen name="tickets" options={{ headerShown: true, title: 'Tickets' }} />
          <Stack.Screen name="ticket/[id]" options={{ headerShown: true, title: 'Ticket' }} />
          <Stack.Screen name="support" options={{ headerShown: true, title: 'Help & support' }} />
          <Stack.Screen name="users" options={{ headerShown: true, title: 'Users & Roles' }} />
          <Stack.Screen name="audit" options={{ headerShown: true, title: 'Audit log' }} />
          <Stack.Screen name="permissions" options={{ headerShown: true, title: 'Permissions' }} />
        </Stack>
        </CallProvider>
      </ToastProvider>
    </RecruitmentProvider>
    </SessionProvider>
  )
}
