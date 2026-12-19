export type RejectionReason =
  | 'already-owned'
  | 'already-reading'
  | 'clock-ahead'
  | 'invalid'
  | 'not-owned'
  | 'not-read'
  | 'unknown-book';

export type OperationOutcome =
  | { status: 'accepted' | 'superseded' }
  | { status: 'rejected'; reason: RejectionReason };
