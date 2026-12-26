import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/icon';

export const COVER_COUNT = 20;

const COLUMNS = 8;
const COVERS_PER_COLUMN = 9;

type Badge = 'owned' | 'wanted' | undefined;

interface WallCover {
  id: string;
  number: number;
  badge: Badge;
  delay: string;
}

export function coverUrl(language: string, number: number): string {
  return `/landing/${language}/covers/${String(number).padStart(2, '0')}.webp`;
}

function coverAt(column: number, row: number): WallCover {
  const pattern = (column * 10 + row) % 9;

  return {
    id: `${column}-${row}`,
    number: ((column * 7 + row * 3) % COVER_COUNT) + 1,
    badge: pattern === 2 || pattern === 7 ? 'owned' : pattern === 5 ? 'wanted' : undefined,
    delay: `${(((column * 3 + row * 5) % 12) * 0.6).toFixed(1)}s`,
  };
}

const WALL = Array.from({ length: COLUMNS }, (_, column) => {
  const covers = Array.from({ length: COVERS_PER_COLUMN }, (_, row) => coverAt(column, row));

  return {
    id: String(column),
    animation: `${column % 2 ? 'wall-down' : 'wall-up'} ${46 + ((column * 9) % 26)}s linear infinite`,
    covers: [...covers, ...covers.map(cover => ({ ...cover, id: `${cover.id}-again` }))],
  };
});

export function BookWall({ language }: { language: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-[-18%] left-1/2 ml-[-470px] flex h-[140%] w-[1000px] gap-3 opacity-70 [transform:perspective(1200px)_rotateX(20deg)_rotateZ(-11deg)] lg:top-[-32%] lg:ml-[-620px] lg:h-[170%] lg:w-[1600px] lg:gap-[18px] lg:[transform:perspective(1500px)_rotateX(24deg)_rotateZ(-11deg)]">
        {WALL.map(({ id, animation, covers }) => (
          <div
            key={id}
            className="flex w-[112px] shrink-0 flex-col gap-3 will-change-transform [animation:var(--wall-column)] lg:w-[176px] lg:gap-[18px]"
            style={{ '--wall-column': animation } as CSSProperties}
          >
            {covers.map(cover => (
              <Cover key={cover.id} language={language} cover={cover} />
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 h-0.5 bg-accent opacity-80 shadow-[0_0_18px_4px_rgba(255,90,54,0.55),0_0_60px_12px_rgba(255,90,54,0.18)] [animation:wall-sweep_6.5s_cubic-bezier(.45,0,.55,1)_infinite]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(18,19,23,0.55)_0%,rgba(18,19,23,0.9)_18%,rgba(18,19,23,0.92)_52%,rgba(18,19,23,0.45)_72%,#121317_100%)] lg:bg-[linear-gradient(90deg,#121317_0%,rgba(18,19,23,0.94)_34%,rgba(18,19,23,0.55)_62%,rgba(18,19,23,0.25)_100%),linear-gradient(0deg,#121317_0%,rgba(18,19,23,0)_22%)]" />
    </div>
  );
}

function Cover({ language, cover }: { language: string; cover: WallCover }) {
  const { t } = useTranslation();

  return (
    <div className="relative shrink-0 overflow-hidden rounded-[4px_8px_8px_4px] bg-raised shadow-[0_18px_34px_rgba(0,0,0,0.5)]">
      <img
        src={coverUrl(language, cover.number)}
        alt=""
        decoding="async"
        className="block h-auto w-full"
      />
      <div className="absolute inset-0 rounded-[inherit] shadow-[inset_5px_0_0_rgba(0,0,0,0.22),inset_0_0_0_1px_rgba(255,255,255,0.06)]" />
      {cover.badge && (
        <span
          className={`absolute top-2 right-2 flex items-center gap-1 rounded-full px-2 py-1 [animation:wall-badge_7s_ease-out_var(--wall-badge-delay)_infinite_backwards] font-bold text-[10px] lg:top-2.5 lg:right-2.5 lg:text-[11px] ${
            cover.badge === 'owned'
              ? 'bg-owned text-[#0d2018] shadow-[0_0_0_4px_rgba(111,219,162,0.25)]'
              : 'bg-wanted text-[#2a0f08] shadow-[0_0_0_4px_rgba(255,138,112,0.25)]'
          }`}
          style={{ '--wall-badge-delay': cover.delay } as CSSProperties}
        >
          <Icon name={cover.badge === 'owned' ? 'check' : 'heart'} className="size-3" />
          {t(`landing.wall.${cover.badge}`)}
        </span>
      )}
    </div>
  );
}
