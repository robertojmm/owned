import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getJson, postJson } from '../api/client';
import type { AuthErrorReason } from '../auth/auth-error';

export interface Invitation {
  code: string;
  expiresAt: string;
}

export interface InvitationAllowance {
  waitingCount: number;
  maxWaiting: number | null;
}

const REASONS_BY_ERROR: Record<string, AuthErrorReason> = {
  InvitationClosedException: 'invitationClosed',
  UsernameTakenException: 'usernameTaken',
  InvalidUsernameException: 'invalidUsername',
  InvalidPasswordException: 'invalidPassword',
  TooManySignUpsException: 'tooManySignUps',
};

const allowanceKey = (userId: string) => ['invitations', userId, 'allowance'];

export function inviteLinkOf(code: string, origin = window.location.origin): string {
  return `${origin}/invite/${code}`;
}

export function useInvitationAllowance(userId: string) {
  return useQuery({
    queryKey: allowanceKey(userId),
    queryFn: ({ signal }) => getJson<InvitationAllowance>('invitations/allowance', signal),
  });
}

export function useCreateInvitation(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => postJson<Invitation>('invitations', {}),
    onSettled: () => queryClient.invalidateQueries({ queryKey: allowanceKey(userId) }),
  });
}

export function useInvitationStatus(code: string) {
  return useQuery({
    queryKey: ['invitations', 'check', code],
    queryFn: () => postJson<{ isOpen: boolean }>('invitations/check', { code }),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export async function signUpWithInvitation(request: {
  code: string;
  username: string;
  password: string;
}): Promise<{ error: { code?: string; status: number } | null }> {
  const response = await fetch('/api/v1/invitations/sign-up', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (response.ok) {
    return { error: null };
  }

  const body = (await response.json().catch(() => ({}))) as { error?: string };

  return { error: { code: body.error, status: response.status } };
}

export function reasonOfInvitationError(error: { code?: string; status: number }): AuthErrorReason {
  const reason = error.code ? REASONS_BY_ERROR[error.code] : undefined;

  if (reason) {
    return reason;
  }

  return error.status === 429 ? 'tooManyAttempts' : 'unexpected';
}
