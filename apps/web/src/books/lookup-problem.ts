import { ApiError } from '../api/get-json';
import type { Translations } from '../i18n/locales/es';

export type LookupProblem = keyof Translations['books']['problems'];

export function getLookupProblem(error: unknown): LookupProblem {
  if (error instanceof ApiError && error.status === 404) {
    return 'notFound';
  }
  if (error instanceof ApiError && error.status === 503) {
    return 'unavailable';
  }

  return 'unexpected';
}
