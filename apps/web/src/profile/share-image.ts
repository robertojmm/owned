import { saveFile } from '../account/api';
import type { ShareResult } from '../sharing/share-link';

export async function shareImage(
  image: Blob,
  name: string,
  title: string,
): Promise<Exclude<ShareResult, 'copied'> | 'saved'> {
  const file = new File([image], name, { type: image.type });
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;

  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });

      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  saveFile(file, name);

  return 'saved';
}
