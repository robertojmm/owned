import { useState } from 'react';

import { coverColor } from '../cover-color';
import { servedCoverUrl } from '../cover-url';

interface BookCoverProps {
  url?: string;
  title: string;
  author?: string;
  isSmall?: boolean;
  className: string;
}

export function BookCover({
  url: givenUrl,
  title,
  author,
  isSmall = false,
  className,
}: BookCoverProps) {
  const url = servedCoverUrl(givenUrl);
  const [failedUrl, setFailedUrl] = useState<string>();
  const frame = `aspect-2/3 shrink-0 overflow-hidden rounded-l-[4px] rounded-r-[8px] shadow-[0_6px_14px_rgba(0,0,0,0.35)] ${className}`;

  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`bg-raised object-cover ${frame}`}
        onError={() => setFailedUrl(url)}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{ backgroundColor: coverColor(title) }}
      className={`@container text-[#fff8ec] shadow-[inset_6px_0_0_rgba(0,0,0,0.18),0_6px_14px_rgba(0,0,0,0.35)] ${frame}`}
    >
      {isSmall ? (
        <span className="flex size-full items-center justify-center font-display font-semibold text-[length:42cqw]">
          {[...title.trim()][0]?.toUpperCase()}
        </span>
      ) : (
        <span className="flex size-full flex-col justify-between py-[10cqw] pr-[8cqw] pl-[13cqw]">
          <span className="line-clamp-4 font-display font-semibold text-[length:14cqw] leading-[1.1]">
            {title}
          </span>
          {author && (
            <span className="line-clamp-2 text-[length:8cqw] uppercase leading-tight tracking-[0.04em] opacity-85">
              {author}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
