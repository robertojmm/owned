import type { InboxItem } from '../ports/notification-inbox';
import type { PushMessage } from '../ports/push-sender';
import type { PushLocale } from '../ports/push-subscriptions';

const TITLE = 'Owned?';

type Texts = {
  [Kind in InboxItem['kind']]: (item: InboxItem) => string;
};

const TEXTS: Record<PushLocale, Texts> = {
  es: {
    follow: ({ actor }) =>
      actor ? `${actor.name} te sigue.` : 'Un lector con perfil privado te sigue.',
    helpful: ({ count, book }) =>
      count === 1
        ? `A 1 lector le ha servido tu reseña de ${book?.title ?? 'un libro'}.`
        : `A ${count} lectores les ha servido tu reseña de ${book?.title ?? 'un libro'}.`,
    goal: ({ year }) => `¡Has cumplido tu reto de ${year}!`,
    'review-removed': ({ book }) =>
      `Un administrador retiró tu reseña de ${book?.title ?? 'un libro'}.`,
    reports: ({ count }) =>
      count === 1
        ? 'Hay 1 denuncia nueva por revisar.'
        : `Hay ${count} denuncias nuevas por revisar.`,
  },
  en: {
    follow: ({ actor }) =>
      actor ? `${actor.name} follows you.` : 'A reader with a private profile follows you.',
    helpful: ({ count, book }) =>
      count === 1
        ? `1 reader found your review of ${book?.title ?? 'a book'} helpful.`
        : `${count} readers found your review of ${book?.title ?? 'a book'} helpful.`,
    goal: ({ year }) => `You reached your ${year} reading goal!`,
    'review-removed': ({ book }) => `An admin took down your review of ${book?.title ?? 'a book'}.`,
    reports: ({ count }) =>
      count === 1
        ? 'There is 1 new report to review.'
        : `There are ${count} new reports to review.`,
  },
};

export function noticePath(item: InboxItem): string {
  switch (item.kind) {
    case 'follow':
      return '/profile';
    case 'reports':
      return '/admin?tab=reports';
    case 'helpful':
    case 'review-removed':
      return item.book ? `/books/by-id/${item.book.id}` : '/notifications';
    default:
      return '/';
  }
}

export function describeNotice(item: InboxItem, locale: PushLocale): PushMessage {
  return {
    title: TITLE,
    body: TEXTS[locale][item.kind](item),
    url: noticePath(item),
    tag: item.id,
  };
}
