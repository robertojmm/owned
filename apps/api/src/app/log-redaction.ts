/** Headers that are logged as they come: any other one may hold a secret or personal data. */
const SAFE_HEADERS = new Set([
  'host',
  'user-agent',
  'accept',
  'accept-language',
  'content-type',
  'content-length',
  'origin',
  'referer',
]);

export const REDACTED = '[Redacted]';

export function redactHeaders(headers: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name,
      SAFE_HEADERS.has(name.toLowerCase()) ? value : REDACTED,
    ]),
  );
}
