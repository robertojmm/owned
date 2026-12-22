import type { Nullish } from '@owned/custom-types';

export interface CoverImage {
  contentType: string;
  bytes: Uint8Array;
}

export abstract class CoverImages {
  abstract find(coverId: number): Promise<Nullish<CoverImage>>;
}
