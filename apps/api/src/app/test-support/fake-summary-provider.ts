import {
  type FoundBook,
  type FoundSummary,
  MetadataProviderUnavailableException,
  SummaryProvider,
} from '@owned/catalog-application';

export class FakeSummaryProvider extends SummaryProvider {
  readonly summaries = new Map<string, FoundSummary[]>();
  readonly asked: string[] = [];
  isDown = false;

  async findSummaries({ source: { bookId } }: FoundBook): Promise<FoundSummary[]> {
    this.asked.push(bookId);

    if (this.isDown) {
      throw new MetadataProviderUnavailableException('wikipedia', new Error('Wikipedia is down'));
    }

    return this.summaries.get(bookId) ?? [];
  }
}
