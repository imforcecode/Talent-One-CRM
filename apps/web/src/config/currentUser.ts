import type { Role } from './navigation'

// Stand-in for the signed-in user until Microsoft 365 sign-in is added.
// Change `role` to preview another department's menu.
export const currentUser = {
  name: 'Nomsa Dlamini',
  title: 'Senior Recruiter',
  initials: 'ND',
  role: 'recruitment' as Role,
}
