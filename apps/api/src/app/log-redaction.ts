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

const SECRET_PATHS = [/(\/shared-wish-lists\/)[^/?#]+/g, /(\/w\/)[^/?#]+/g, /(\/invite\/)[^/?#]+/g];

export function redactUrl(url: unknown): unknown {
  return typeof url === 'string'
    ? SECRET_PATHS.reduce((redacted, path) => redacted.replace(path, `$1${REDACTED}`), url)
    : url;
}

interface LoggedRequest {
  url?: unknown;
  params?: unknown;
  headers: Record<string, unknown>;
  [field: string]: unknown;
}

export function redactRequest(request: LoggedRequest): LoggedRequest {
  const url = redactUrl(request.url);
  const headers = redactHeaders(request.headers);

  return {
    ...request,
    url,
    params: url === request.url ? request.params : REDACTED,
    headers: Object.fromEntries(
      Object.entries(headers).map(([name, value]) => [
        name,
        name.toLowerCase() === 'referer' ? redactUrl(value) : value,
      ]),
    ),
    remoteAddress: REDACTED,
  };
}
