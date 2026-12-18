import type { ReactNode } from 'react';

import { BackButton } from '../../components/back-button';
import { coverColor } from '../cover-color';
import { BookCover } from './book-cover';

interface BookHeroProps {
  title: string;
  subtitle?: string;
  authors: string[];
  coverUrl?: string;
  details: (string | number | undefined)[];
  children?: ReactNode;
}

export function BookHero({ title, subtitle, authors, coverUrl, details, children }: BookHeroProps) {
  const line = details.filter(Boolean).join(' · ');

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80"
        style={{
          background: `linear-gradient(180deg, color-mix(in srgb, ${coverColor(title)} 55%, #121317), #121317)`,
        }}
      />
      <div className="relative flex flex-col gap-[18px]">
        <header className="flex h-11 items-center">
          <BackButton isOverImage />
        </header>
        <div className="flex items-end gap-[18px]">
          <BookCover
            url={coverUrl}
            title={title}
            author={authors[0]}
            className="w-28 shrink-0 lg:w-36"
          />
          <div className="flex min-w-0 flex-col gap-1.5 pb-1.5">
            <h1 className="font-display font-semibold text-[32px] leading-[1.05] lg:text-[40px]">
              {title}
            </h1>
            {subtitle && <span className="text-[15px] text-ink/80">{subtitle}</span>}
            {authors.length > 0 && (
              <span className="text-[15px] text-muted">{authors.join(', ')}</span>
            )}
            {line && <span className="text-[13px] text-muted tabular-nums">{line}</span>}
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
