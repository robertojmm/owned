export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API answered with a ${status}`);
  }
}

export function isUnreachable(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status >= 500;
}

export async function withTimeout<Result>(
  signal: AbortSignal,
  timeInMs: number,
  ask: (signal: AbortSignal) => Promise<Result>,
): Promise<Result> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, timeInMs);

  signal.addEventListener('abort', abort, { once: true });

  try {
    return await ask(controller.signal);
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}

export async function getJson<Body>(path: string, signal?: AbortSignal): Promise<Body> {
  const response = await request(path, { signal });

  return response.json();
}

export async function postJson<Body>(path: string, body: object): Promise<Body> {
  const response = await request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  return response.json();
}

export async function putJson(path: string, body: object): Promise<void> {
  await request(path, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function remove(path: string, body?: object): Promise<void> {
  await request(
    path,
    body
      ? {
          method: 'DELETE',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      : { method: 'DELETE' },
  );
}

export async function post(path: string, body: object): Promise<void> {
  await request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(`/api/v1/${path}`, init);

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return response;
}
