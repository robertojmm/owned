import type { Nullish } from '@owned/custom-types';

export interface BookLabel {
  title: string;
  coverUrl?: Nullish<string>;
}
