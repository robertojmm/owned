import type { CollectionEntryData, PersonalData } from '../ports/personal-data-reader';

export interface BookView {
  bookId: string;
  title: string;
  authors: string[];
}

export interface CollectionEntryView {
  bookId: string | null;
  isbn: string | null;
  title: string | null;
  authors: string[];
  editionTitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  isAddedByHand: boolean;
  formats?: string[];
  addedAt: string;
}

export interface ReadingView extends BookView {
  isFinished: boolean;
  startedOn: string | null;
  finishedOn: string | null;
  page?: number;
  pages?: number;
}

export interface RatingView extends BookView {
  stars: number;
  ratedAt: string;
}

export interface ReviewView extends BookView {
  text: string;
  hasSpoilers: boolean;
  writtenAt: string;
  updatedAt: string;
}

export interface PersonalDataView {
  exportedAt: string;
  account: { username: string; name: string; memberSince: string };
  profile: { avatar: { style: string; seed: string }; isPublic: boolean } | null;
  sharesWishList: boolean;
  owned: CollectionEntryView[];
  wanted: CollectionEntryView[];
  readings: ReadingView[];
  ratings: RatingView[];
  reviews: ReviewView[];
  goals: { year: number; target: number }[];
  following: { username: string; followedAt: string }[];
  suggestions: SuggestionView[];
  invitedBy: string | null;
  invitations: SentInvitationView[];
}

export interface SentInvitationView {
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  joinedAs: string | null;
}

export interface SuggestionView {
  kind: string;
  bookId: string;
  title: string;
  isbn: string | null;
  changes: object;
  comment: string | null;
  outcome: string | null;
  reason: string | null;
  suggestedAt: string;
  resolvedAt: string | null;
}

export function toPersonalDataView(data: PersonalData, exportedAt: Date): PersonalDataView {
  return {
    exportedAt: exportedAt.toISOString(),
    account: { ...data.account, memberSince: data.account.memberSince.toISOString() },
    profile: data.profile
      ? {
          avatar: { style: data.profile.avatarStyle, seed: data.profile.avatarSeed },
          isPublic: data.profile.isPublic,
        }
      : null,
    sharesWishList: data.sharesWishList,
    owned: data.owned.map(toEntryView),
    wanted: data.wanted.map(toEntryView),
    readings: data.readings.map(reading => ({
      bookId: reading.bookId,
      title: reading.title,
      authors: reading.authors,
      isFinished: reading.isFinished,
      startedOn: reading.startedOn ?? null,
      finishedOn: reading.finishedOn ?? null,
      ...(typeof reading.page === 'number' &&
        typeof reading.pages === 'number' && { page: reading.page, pages: reading.pages }),
    })),
    ratings: data.ratings.map(rating => ({
      bookId: rating.bookId,
      title: rating.title,
      authors: rating.authors,
      stars: rating.stars,
      ratedAt: rating.ratedAt.toISOString(),
    })),
    reviews: data.reviews.map(review => ({
      bookId: review.bookId,
      title: review.title,
      authors: review.authors,
      text: review.text,
      hasSpoilers: review.hasSpoilers,
      writtenAt: review.writtenAt.toISOString(),
      updatedAt: review.updatedAt.toISOString(),
    })),
    goals: data.goals.map(({ year, target }) => ({ year, target })),
    following: data.following.map(({ username, followedAt }) => ({
      username,
      followedAt: followedAt.toISOString(),
    })),
    suggestions: data.suggestions.map(({ suggestedAt, resolvedAt, ...suggestion }) => ({
      ...suggestion,
      suggestedAt: suggestedAt.toISOString(),
      resolvedAt: resolvedAt?.toISOString() ?? null,
    })),
    invitedBy: data.invitedBy,
    invitations: data.invitations.map(invitation => ({
      createdAt: invitation.createdAt.toISOString(),
      expiresAt: invitation.expiresAt.toISOString(),
      usedAt: invitation.usedAt?.toISOString() ?? null,
      joinedAs: invitation.joinedAs,
    })),
  };
}

function toEntryView(entry: CollectionEntryData): CollectionEntryView {
  return {
    bookId: entry.bookId ?? null,
    isbn: entry.isbn ?? null,
    title: entry.title ?? null,
    authors: entry.authors,
    editionTitle: entry.editionTitle ?? null,
    publisher: entry.publisher ?? null,
    publishedYear: entry.publishedYear ?? null,
    isAddedByHand: entry.isAddedByHand,
    ...(entry.formats && { formats: entry.formats }),
    addedAt: entry.addedAt.toISOString(),
  };
}
