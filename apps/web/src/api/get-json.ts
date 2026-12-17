export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`The API answered with a ${status}`);
  }
}

export async function getJson<Body>(path: string, signal?: AbortSignal): Promise<Body> {
  const response = await fetch(`/api/v1/${path}`, { signal });

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  return response.json();
}
