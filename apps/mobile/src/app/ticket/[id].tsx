import { useLocalSearchParams } from 'expo-router'
import { TicketScreen } from '../../features/admin/TicketsScreen'

/** A ticket. The state only holds tickets this person may see. */
export default function TicketRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <TicketScreen id={id} />
}
