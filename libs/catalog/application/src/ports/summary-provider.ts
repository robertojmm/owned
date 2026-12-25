import type { FoundBook } from './metadata-provider';

export interface FoundSummary {
  language: string;
  text: string;
  url: string;
}

export abstract class SummaryProvider {
  abstract findSummaries(book: FoundBook): Promise<FoundSummary[]>;
}
