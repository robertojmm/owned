import type { Nullish } from '@owned/custom-types';
import { invariant, ValueObject } from '@owned/domain-driven-design-domain';

export const FORMATS = ['paper', 'ebook'] as const;

export type Format = (typeof FORMATS)[number];

export class Formats extends ValueObject<{ values: readonly Format[] }> {
  protected constructor(props: { values: readonly Format[] }) {
    super(props);
  }

  static paper(): Formats {
    return new Formats({ values: ['paper'] });
  }

  static isFormat(value: unknown): value is Format {
    return FORMATS.includes(value as Format);
  }

  static fromPrimitives(values: readonly string[]): Formats {
    invariant('A book is kept in one format at least', values.length > 0);

    for (const value of values) {
      invariant(`Unknown format: '${value}'`, Formats.isFormat(value));
    }

    return new Formats({ values: FORMATS.filter(format => values.includes(format)) });
  }

  static suggestedFor(editionFormat: Nullish<string>): Formats {
    return editionFormat === 'ebook' ? Formats.fromPrimitives(['ebook']) : Formats.paper();
  }

  static of(kept: readonly Formats[]): Format[] {
    return FORMATS.filter(format => kept.some(formats => formats.has(format)));
  }

  get isPaperOnly(): boolean {
    return this.props.values.length === 1 && this.has('paper');
  }

  has(format: Format): boolean {
    return this.props.values.includes(format);
  }

  isEqualTo(other: Formats): boolean {
    return this.props.values.join() === other.props.values.join();
  }

  toPrimitives(): Format[] {
    return [...this.props.values];
  }
}
