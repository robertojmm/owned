import {
  type CoverImage,
  CoverImages,
  CoversUnavailableException,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';

export class FakeCoverImages extends CoverImages {
  readonly images = new Map<number, CoverImage>();
  readonly asked: number[] = [];
  isDown = false;

  async find(coverId: number): Promise<Nullish<CoverImage>> {
    this.asked.push(coverId);

    if (this.isDown) {
      throw new CoversUnavailableException(new Error('Open Library is down'));
    }

    return this.images.get(coverId);
  }
}
