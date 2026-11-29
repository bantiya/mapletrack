export const APP_NAME = 'MapleTrack'

export const STATUSES = ['Researching', 'Shortlisted', 'Applying', 'Applied', 'Admitted', 'Rejected']

// Statuses where the deadline no longer needs attention
export const DONE_STATUSES = ['Applied', 'Admitted', 'Rejected']

// Starting checklist for every course. Each course can add its own items or remove these.
export const DEFAULT_DOCS = [
  'Statement of purpose',
  'Resume / CV',
  'Transcripts',
  'Recommendation letter 1',
  'Recommendation letter 2',
  'Recommendation letter 3',
  'English test score sent',
  'Application fee paid',
  'Application submitted',
]
