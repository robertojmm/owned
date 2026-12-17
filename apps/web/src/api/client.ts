export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API answered with a ${status}`);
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

export async function remove(path: string): Promise<void> {
  await request(path, { method: 'DELETE' });
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const response = await fetch(`/api/v1/${path}`, init);

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return response;
}
