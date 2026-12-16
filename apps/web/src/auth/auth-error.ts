import type { Translations } from '../i18n/locales/es';

export type AuthErrorReason = keyof Translations['auth']['errors'];

const REASONS_BY_CODE: Record<string, AuthErrorReason> = {
  USERNAME_IS_ALREADY_TAKEN: 'usernameTaken',
  INVALID_USERNAME: 'invalidUsername',
  USERNAME_TOO_SHORT: 'invalidUsername',
  USERNAME_TOO_LONG: 'invalidUsername',
  PASSWORD_TOO_SHORT: 'invalidPassword',
  PASSWORD_TOO_LONG: 'invalidPassword',
  INVALID_USERNAME_OR_PASSWORD: 'wrongCredentials',
  TOO_MANY_SIGN_UPS: 'tooManySignUps',
};

/** Why Better Auth turned down a sign-up or a sign-in, in a way the user can be told. */
export function getAuthErrorReason(error: { code?: string; status: number }): AuthErrorReason {
  const reason = error.code ? REASONS_BY_CODE[error.code] : undefined;

  if (reason) {
    return reason;
  }

  return error.status === 429 ? 'tooManyAttempts' : 'unexpected';
}
