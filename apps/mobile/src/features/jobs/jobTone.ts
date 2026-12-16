import type { JobStatus } from '@shared/types'

export const JOB_TONE: Record<JobStatus, 'green' | 'amber' | 'neutral'> = { Open: 'green', 'On hold': 'amber', Filled: 'neutral' }
