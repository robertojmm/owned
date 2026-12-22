import type { AvatarStyle } from '@owned/reading-domain';

export interface Avatar {
  style: AvatarStyle;
  seed: string;
}

export interface ReaderProfile {
  avatar: Avatar;
  isPublic: boolean;
}

export interface ProfileBook {
  bookId: string;
  title: string;
  authors: string[];
  coverUrl?: string;
  rating?: number;
}

export interface PublicProfile {
  username: string;
  name: string;
  avatar: Avatar;
  memberSince: string;
  isPublic: boolean;
  isOwn: boolean;
  ownedCount: number;
  readCount: number;
  reading: ProfileBook[];
  read: ProfileBook[];
}
