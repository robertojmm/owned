import { useEffect, useState } from 'react';

import { useReaderProfile } from '../api';
import { drawAvatar } from '../draw-avatar';
import type { Avatar as AvatarValue } from '../types';

const drawings = new Map<string, string>();

interface AvatarProps {
  avatar?: AvatarValue;
  name: string;
  className: string;
}

export function Avatar({ avatar, name, className }: AvatarProps) {
  const drawing = useDrawing(avatar);
  const frame = `flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-raised font-display font-semibold ${className}`;

  if (drawing) {
    return <img src={drawing} alt="" aria-hidden="true" className={frame} />;
  }

  return (
    <span aria-hidden="true" className={frame}>
      {[...name][0]?.toUpperCase()}
    </span>
  );
}

export function ReaderAvatar({
  userId,
  name,
  className,
}: {
  userId: string;
  name: string;
  className: string;
}) {
  const { data } = useReaderProfile(userId);

  return <Avatar avatar={data?.avatar} name={name} className={className} />;
}

function useDrawing(avatar?: AvatarValue): string | undefined {
  const key = avatar && `${avatar.style}:${avatar.seed}`;
  const [, setDrawn] = useState<string>();

  useEffect(() => {
    if (!key || drawings.has(key)) {
      return;
    }

    const [style, seed] = key.split(':') as [AvatarValue['style'], string];
    let isCurrent = true;

    drawAvatar({ style, seed })
      .then(drawing => {
        drawings.set(key, drawing);

        if (isCurrent) {
          setDrawn(key);
        }
      })
      .catch(console.error);

    return () => {
      isCurrent = false;
    };
  }, [key]);

  return key ? drawings.get(key) : undefined;
}
