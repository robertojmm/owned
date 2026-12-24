import { useTranslation } from 'react-i18next';

import type { BookValues, EditionValues } from '../api';

type Field = keyof BookValues | keyof EditionValues;
type Value = string | string[] | number | null | undefined;

export interface Change {
  part: 'book' | 'edition';
  field: Field;
  current?: Value;
  proposed: Value;
}

export function changesOf(
  book?: { current?: BookValues; proposed: Partial<BookValues> },
  edition?: { current?: EditionValues; proposed: Partial<EditionValues> },
): Change[] {
  const of = <Values extends object>(
    part: Change['part'],
    group?: { current?: Values; proposed: Partial<Values> },
  ): Change[] =>
    group
      ? Object.entries(group.proposed).map(([field, proposed]) => ({
          part,
          field: field as Field,
          current: group.current?.[field as keyof Values] as Value,
          proposed: proposed as Value,
        }))
      : [];

  return [...of('book', book), ...of('edition', edition)];
}

export function ChangeList({ changes, hasParts }: { changes: Change[]; hasParts: boolean }) {
  const { t } = useTranslation();
  const show = (value: Value) =>
    value === null || value === undefined || value === ''
      ? t('curation.empty')
      : Array.isArray(value)
        ? value.join(', ')
        : String(value);

  return (
    <dl className="flex flex-col gap-2.5">
      {changes.map(change => (
        <div key={`${change.part}-${change.field}`} className="flex flex-col gap-0.5">
          <dt className="font-semibold text-[13px] text-muted">
            {hasParts
              ? `${t(`curation.parts.${change.part}`)} · ${t(`curation.fields.${change.field}`)}`
              : t(`curation.fields.${change.field}`)}
          </dt>
          <dd className="flex flex-wrap items-baseline gap-x-2 text-[15px]">
            {change.current !== undefined && (
              <>
                <del className="text-muted">{show(change.current)}</del>
                <span aria-hidden="true" className="text-muted">
                  →
                </span>
              </>
            )}
            <ins className="font-medium no-underline">{show(change.proposed)}</ins>
          </dd>
        </div>
      ))}
    </dl>
  );
}
