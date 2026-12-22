const OPEN_LIBRARY_COVER =
  /^https:\/\/covers\.openlibrary\.org\/b\/id\/([1-9]\d{0,11})-[SML]\.jpg$/;

export const COVERS_PATH = '/api/v1/covers/';

export function servedCoverUrl(url: string): string;
export function servedCoverUrl(url?: string): string | undefined;
export function servedCoverUrl(url?: string): string | undefined {
  const coverId = url?.match(OPEN_LIBRARY_COVER)?.[1];

  return coverId ? `${COVERS_PATH}${coverId}` : url;
}
