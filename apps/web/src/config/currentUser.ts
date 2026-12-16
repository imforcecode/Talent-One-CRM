import { RECRUITER } from '@shared/recruiter-dashboard'
import type { User } from '@shared/types'

// Stand-in for the signed-in user until Microsoft 365 sign-in is added.
// Change `role` to preview another department's menu.
export const currentUser: User = { ...RECRUITER }
