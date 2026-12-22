import { Query } from '@owned/domain-driven-design-application';

import { CoverNotFoundException } from '../exceptions/cover-not-found.exception';
import type { CoverImage, CoverImages } from '../ports/cover-images';

export const COVER_ID_PATTERN = /^[1-9]\d{0,11}$/;

export interface GetCoverInput {
  coverId: string;
}

export class GetCoverQuery extends Query<GetCoverInput, CoverImage> {
  constructor(private readonly covers: CoverImages) {
    super();
  }

  async execute({ coverId }: GetCoverInput): Promise<CoverImage> {
    if (!COVER_ID_PATTERN.test(coverId)) {
      throw new CoverNotFoundException(coverId);
    }

    const cover = await this.covers.find(Number(coverId));

    if (!cover) {
      throw new CoverNotFoundException(coverId);
    }

    return cover;
  }
}
