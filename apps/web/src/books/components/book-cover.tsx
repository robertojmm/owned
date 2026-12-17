import { useState } from 'react';

interface BookCoverProps {
  url?: string;
  title: string;
  className: string;
}

export function BookCover({ url, title, className }: BookCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const frame = `aspect-2/3 shrink-0 overflow-hidden rounded-md shadow-lg ${className}`;

  if (!url || url === failedUrl) {
    return (
      <div
        aria-hidden="true"
        className={`flex items-center justify-center border border-ink/15 bg-surface p-2 text-center font-display text-ink/60 text-xs ${frame}`}
      >
        <span className="line-clamp-4">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`bg-ink/10 object-cover ${frame}`}
      onError={() => setFailedUrl(url)}
    />
  );
}
