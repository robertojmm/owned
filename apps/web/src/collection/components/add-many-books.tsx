import { type FormEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAIN_BUTTON, OTHER_BUTTON } from '../../components/button-styles';
import { Notice } from '../../components/notice';
import { Camera } from '../../scanner/components/camera';
import { useAddManyBooks } from '../api';
import { addToList, type ListChange, readPastedIsbns } from '../isbn-list';
import type { AddedBook, ShelfList } from '../types';
import { useIsbnList } from '../use-isbn-list';

const VIBRATION_IN_MS = 50;
const LISTS: ShelfList[] = ['owned', 'wanted'];
const STATUSES: AddedBook['status'][] = ['added', 'pending', 'already-owned', 'invalid'];

export function AddManyBooks({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [list, setList] = useIsbnList(userId);
  const [destination, setDestination] = useState<ShelfList>('owned');
  const [scanned, setScanned] = useState<{ isbn: string; isNew: boolean; isFull: boolean }>();
  const lastScanned = useRef<string>(undefined);
  const addMany = useAddManyBooks(userId);

  if (addMany.data) {
    return (
      <Results
        results={addMany.data}
        list={addMany.variables.list}
        onMore={() => addMany.reset()}
      />
    );
  }

  function add(isbns: string[]): ListChange {
    const change = addToList(list, isbns);
    setList(change.list);

    return change;
  }

  function onScanned(isbn: string) {
    if (lastScanned.current === isbn) {
      return;
    }
    lastScanned.current = isbn;

    const change = add([isbn]);
    const isNew = change.added.length > 0;

    if (isNew) {
      navigator.vibrate?.(VIBRATION_IN_MS);
    }
    setScanned({ isbn, isNew, isFull: change.left.length > 0 });
  }

  function send() {
    addMany.mutate(
      { list: destination, isbns: list },
      {
        onSuccess: () => {
          setList([]);
          lastScanned.current = undefined;
          setScanned(undefined);
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <Camera
          hint={
            scanned
              ? t(
                  scanned.isFull
                    ? 'addMany.full'
                    : scanned.isNew
                      ? 'addMany.scanned'
                      : 'addMany.alreadyInList',
                  { isbn: scanned.isbn },
                )
              : t('addMany.scanHint')
          }
          onIsbn={onScanned}
        />
      </section>

      <PasteForm onIsbns={add} />

      <section aria-labelledby="isbn-list-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="isbn-list-title" className="font-display text-2xl">
            {t('addMany.listTitle', { count: list.length })}
          </h2>
          {list.length > 0 && (
            <button
              type="button"
              className="cursor-pointer text-ink/70 text-sm underline underline-offset-4 hover:text-ink"
              onClick={() => setList([])}
            >
              {t('addMany.clear')}
            </button>
          )}
        </div>
        {list.length === 0 ? (
          <p className="mt-1 text-ink/60 text-sm">{t('addMany.empty')}</p>
        ) : (
          <ul className="mt-2 max-h-80 divide-y divide-ink/10 overflow-y-auto">
            {list.map(isbn => (
              <li key={isbn} className="flex items-center justify-between gap-3 py-2">
                <span className="tabular-nums">ISBN {isbn}</span>
                <button
                  type="button"
                  aria-label={t('addMany.remove', { isbn })}
                  className="cursor-pointer rounded-full px-3 py-1 text-ink/60 hover:bg-ink/10 hover:text-ink"
                  onClick={() => setList(list.filter(other => other !== isbn))}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {list.length > 0 && (
        <section className="flex flex-col gap-4">
          <fieldset aria-label={t('addMany.destination')} className="flex flex-wrap gap-2">
            {LISTS.map(option => (
              <button
                key={option}
                type="button"
                aria-pressed={destination === option}
                className={`cursor-pointer rounded-full border px-4 py-1.5 ${
                  destination === option
                    ? 'border-accent bg-accent/15 font-semibold'
                    : 'border-ink/25 text-ink/70 hover:text-ink'
                }`}
                onClick={() => setDestination(option)}
              >
                {t(`shelf.${option}`)}
              </button>
            ))}
          </fieldset>
          <button
            type="button"
            className={`${MAIN_BUTTON} self-start`}
            disabled={addMany.isPending}
            onClick={send}
          >
            {addMany.isPending
              ? t('addMany.sending')
              : t(`addMany.submit.${destination}`, { count: list.length })}
          </button>
          {addMany.isError && (
            <Notice title={t('addMany.failed.title')} hint={t('addMany.failed.hint')} />
          )}
        </section>
      )}
    </div>
  );
}

function PasteForm({ onIsbns }: { onIsbns: (isbns: string[]) => ListChange }) {
  const { t } = useTranslation();
  const id = useId();
  const [text, setText] = useState('');
  const [report, setReport] = useState<{ change: ListChange; invalid: string[] }>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const { isbns, invalid } = readPastedIsbns(text);
    const change = onIsbns(isbns);
    setReport({ change, invalid });
    setText(invalid.join('\n'));
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-sm">
        {t('addMany.pasteLabel')}
      </label>
      <textarea
        id={id}
        rows={4}
        value={text}
        aria-describedby={`${id}-hint`}
        className="rounded-xl border border-ink/25 bg-surface-deep/70 px-4 py-2.5 text-ink tabular-nums outline-accent focus:border-accent focus:outline-2"
        onChange={event => setText(event.target.value)}
      />
      <p id={`${id}-hint`} className="text-ink/60 text-xs">
        {t('addMany.pasteHint')}
      </p>
      <button type="submit" className={`${OTHER_BUTTON} mt-2 self-start`} disabled={!text.trim()}>
        {t('addMany.pasteButton')}
      </button>
      {report && (
        <p role="status" className="mt-2 text-ink/75 text-sm">
          {[
            t('addMany.pasted', { count: report.change.added.length }),
            report.change.repeated.length > 0 &&
              t('addMany.repeated', { count: report.change.repeated.length }),
            report.change.left.length > 0 &&
              t('addMany.left', { count: report.change.left.length }),
            report.invalid.length > 0 && t('addMany.invalid', { count: report.invalid.length }),
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      )}
    </form>
  );
}

interface ResultsProps {
  results: AddedBook[];
  list: ShelfList;
  onMore: () => void;
}

function Results({ results, list, onMore }: ResultsProps) {
  const { t } = useTranslation();
  const notAdded = results.flatMap(({ isbn, status }) =>
    status === 'already-owned' || status === 'invalid' ? [{ isbn, status }] : [],
  );

  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-display text-2xl">{t('addMany.results.title')}</h2>
      <ul className="flex flex-col gap-1">
        {STATUSES.map(status => {
          const count = results.filter(result => result.status === status).length;

          return count > 0 && <li key={status}>{t(`addMany.results.${status}`, { count })}</li>;
        })}
      </ul>
      {notAdded.length > 0 && (
        <ul className="divide-y divide-ink/10">
          {notAdded.map(({ isbn, status }) => (
            <li key={isbn} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span className="tabular-nums">{isbn}</span>
              <span className="text-ink/60">{t(`addMany.results.why.${status}`)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={MAIN_BUTTON} onClick={onMore}>
          {t('addMany.results.more')}
        </button>
        <Link to={`/${list}`} className={OTHER_BUTTON}>
          {t(`addMany.results.see.${list}`)}
        </Link>
      </div>
    </section>
  );
}
