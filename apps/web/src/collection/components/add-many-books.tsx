import { type FormEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAIN_BUTTON, OTHER_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { Notice } from '../../components/notice';
import { Segmented } from '../../components/segmented';
import { useIsOnline } from '../../pwa/use-is-online';
import { Camera } from '../../scanner/components/camera';
import { playSound } from '../../sounds/play-sound';
import { useAddManyBooks, useShelf } from '../api';
import { addToList, type ListChange, readPastedIsbns } from '../isbn-list';
import type { AddedBook, ShelfList } from '../types';
import { useIsbnList } from '../use-isbn-list';

const VIBRATION_IN_MS = 50;
const STATUSES: AddedBook['status'][] = ['added', 'pending', 'queued', 'already-owned', 'invalid'];
const PANEL =
  'absolute inset-x-0 top-[290px] bottom-0 flex flex-col rounded-t-[28px] border-line border-t bg-surface';

interface AddManyBooksProps {
  userId: string;
  isPasting: boolean;
  onPasted: () => void;
}

export function AddManyBooks({ userId, isPasting, onPasted }: AddManyBooksProps) {
  const { t } = useTranslation();
  const [list, setList] = useIsbnList(userId);
  const [destination, setDestination] = useState<ShelfList>('owned');
  const [scanned, setScanned] = useState<{ isbn: string; isNew: boolean; isFull: boolean }>();
  const lastScanned = useRef<string>(undefined);
  const addMany = useAddManyBooks(userId);
  const isOnline = useIsOnline();
  const owned = useShelf(userId, 'owned');
  const ownedIsbns = new Set(
    owned.data?.flatMap(book => book.entries.map(({ isbn }) => isbn)).filter(Boolean),
  );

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
      playSound('listed');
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

  const newest = list[0];

  return (
    <>
      <Camera
        hint={
          scanned
            ? t(
                scanned.isFull
                  ? 'addMany.full'
                  : scanned.isNew
                    ? 'addMany.scanned'
                    : 'addMany.alreadyInList',
              )
            : t('addMany.scanHint')
        }
        isHintDone={scanned?.isNew && !scanned.isFull}
        className="absolute inset-x-0 top-0 h-[310px]"
        frameClassName="inset-x-[60px] top-[110px] h-[125px]"
        hintClassName="top-[250px]"
        onIsbn={onScanned}
      />

      <section aria-labelledby="isbn-list-title" className={PANEL}>
        <span aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line" />
        {addMany.data ? (
          <Results
            results={addMany.data}
            list={addMany.variables.list}
            onMore={() => addMany.reset()}
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-2">
              <h2 id="isbn-list-title" className="font-display font-semibold text-[22px]">
                {t('addMany.listTitle', { count: list.length })}
              </h2>
              {list.length > 0 && (
                <button
                  type="button"
                  className="cursor-pointer text-muted text-sm underline underline-offset-4 hover:text-ink"
                  onClick={() => setList([])}
                >
                  {t('addMany.clear')}
                </button>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5">
              {isPasting && <PasteForm onIsbns={add} onDone={onPasted} />}
              {list.length === 0 ? (
                <p className="border-line border-t py-4 text-muted text-sm">{t('addMany.empty')}</p>
              ) : (
                <ul>
                  {list.map(isbn => {
                    const state =
                      isbn === newest && scanned?.isbn === isbn
                        ? 'newest'
                        : ownedIsbns.has(isbn)
                          ? 'owned'
                          : 'new';

                    return (
                      <li key={isbn} className="flex items-center gap-3 border-line border-t py-3">
                        <span
                          aria-hidden="true"
                          className={`size-2 shrink-0 rounded-full ${
                            state === 'newest'
                              ? 'bg-accent'
                              : state === 'owned'
                                ? 'bg-owned'
                                : 'bg-muted'
                          }`}
                        />
                        <span className="flex flex-1 flex-col gap-0.5">
                          <span className="font-semibold text-[15px] tabular-nums">{isbn}</span>
                          <span className="text-muted text-xs">{t(`addMany.states.${state}`)}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={t('addMany.remove', { isbn })}
                          className="flex size-10 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-ink/10 hover:text-ink"
                          onClick={() => setList(list.filter(other => other !== isbn))}
                        >
                          <Icon name="close" className="size-[18px]" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="flex flex-col gap-3 border-line border-t px-5 pt-3.5 pb-[max(env(safe-area-inset-bottom),20px)]">
              {addMany.isError && (
                <Notice title={t('addMany.failed.title')} hint={t('addMany.failed.hint')} />
              )}
              {!isOnline && (
                <p role="status" className="text-muted text-sm">
                  {t('pwa.sendLater')}
                </p>
              )}
              <Segmented<ShelfList>
                label={t('addMany.destination')}
                value={destination}
                isStretched
                options={[
                  { value: 'owned', label: t('shelf.owned') },
                  { value: 'wanted', label: t('shelf.wanted') },
                ]}
                onChange={setDestination}
              />
              <button
                type="button"
                className={MAIN_BUTTON}
                disabled={addMany.isPending || list.length === 0}
                onClick={send}
              >
                {addMany.isPending
                  ? t('addMany.sending')
                  : t('addMany.submit', { count: list.length })}
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

interface PasteFormProps {
  onIsbns: (isbns: string[]) => ListChange;
  onDone: () => void;
}

function PasteForm({ onIsbns, onDone }: PasteFormProps) {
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

    if (invalid.length === 0) {
      onDone();
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5 pb-4">
      <label htmlFor={id} className="font-semibold text-[13px]">
        {t('addMany.pasteLabel')}
      </label>
      <textarea
        id={id}
        rows={4}
        value={text}
        aria-describedby={`${id}-hint`}
        className="rounded-[14px] border border-line bg-surface-deep px-3.5 py-2.5 text-ink tabular-nums outline-none focus:border-accent"
        onChange={event => setText(event.target.value)}
      />
      <p id={`${id}-hint`} className="text-muted text-xs">
        {t('addMany.pasteHint')}
      </p>
      <button
        type="submit"
        className={`${SMALL_OTHER_BUTTON} mt-1 self-start`}
        disabled={!text.trim()}
      >
        {t('addMany.pasteButton')}
      </button>
      {report && (
        <p role="status" className="mt-1 text-muted text-sm">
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
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-3 pb-6">
      <h2 id="isbn-list-title" className="font-display font-semibold text-[22px]">
        {t('addMany.results.title')}
      </h2>
      <ul className="flex flex-col gap-1 text-[15px]">
        {STATUSES.map(status => {
          const count = results.filter(result => result.status === status).length;

          return count > 0 && <li key={status}>{t(`addMany.results.${status}`, { count })}</li>;
        })}
      </ul>
      {notAdded.length > 0 && (
        <ul>
          {notAdded.map(({ isbn, status }) => (
            <li
              key={isbn}
              className="flex flex-wrap justify-between gap-2 border-line border-t py-2.5 text-sm"
            >
              <span className="tabular-nums">{isbn}</span>
              <span className="text-muted">{t(`addMany.results.why.${status}`)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-col gap-3">
        <button type="button" className={MAIN_BUTTON} onClick={onMore}>
          {t('addMany.results.more')}
        </button>
        <Link to={`/${list}`} className={OTHER_BUTTON}>
          {t(`addMany.results.see.${list}`)}
        </Link>
      </div>
    </div>
  );
}
