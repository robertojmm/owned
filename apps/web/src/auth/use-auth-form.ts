import { useState } from 'react';
import { useNavigate } from 'react-router';

import { type AuthErrorReason, getAuthErrorReason } from './auth-error';
import { useNextPath } from './next-path';

type AuthRequest = () => Promise<{ error: { code?: string; status: number } | null }>;

/** Sends a sign-in or sign-up, and goes back to where the user was when it succeeds. */
export function useAuthForm() {
  const navigate = useNavigate();
  const nextPath = useNextPath();
  const [error, setError] = useState<AuthErrorReason | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(request: AuthRequest, destination = nextPath) {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await request();

      if (response.error) {
        setError(getAuthErrorReason(response.error));
      } else {
        navigate(destination, { replace: true });
      }
    } catch {
      setError('unexpected');
    } finally {
      setIsSubmitting(false);
    }
  }

  return { error, isSubmitting, nextPath, submit, fail: setError };
}
