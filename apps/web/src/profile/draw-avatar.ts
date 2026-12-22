import type { Avatar } from './types';

export const AVATAR_BACKGROUNDS = ['ff5a36', '6fdba2', 'f5b84a', 'ff8a70', '3a3d48'];

const DRAWERS = {
  lorelei: () => import('./styles/lorelei'),
  notionists: () => import('./styles/notionists'),
};

export async function drawAvatar({ style, seed }: Avatar): Promise<string> {
  const { draw } = await DRAWERS[style]();

  return draw(seed);
}
