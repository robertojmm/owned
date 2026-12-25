import type { InboxItem } from '../ports/notification-inbox';
import type { PushMessage } from '../ports/push-sender';
import type { PushLocale } from '../ports/push-subscriptions';
import type { ReviewRule } from '../value-objects/review-rule';

const TITLE = 'Owned?';

type Texts = {
  [Kind in InboxItem['kind']]: (item: InboxItem) => string;
};

const RULES: Record<PushLocale, Record<ReviewRule, string>> = {
  es: {
    spoilers: 'cuenta la trama sin marcarla como spoiler',
    offensive: 'insulta, acosa o incita al odio',
    spam: 'es publicidad o spam',
    'off-topic': 'no habla del libro',
    'personal-data': 'publica datos personales de otra persona',
    illegal: 'tiene contenido ilegal',
  },
  en: {
    spoilers: 'it tells the plot without marking it as a spoiler',
    offensive: 'it insults, harasses or stirs up hatred',
    spam: 'it is advertising or spam',
    'off-topic': 'it is not about the book',
    'personal-data': "it shares someone else's personal data",
    illegal: 'it has illegal content',
  },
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
    'review-removed': ({ book, rule }) =>
      rule
        ? `Un administrador retiró tu reseña de ${book?.title ?? 'un libro'} porque ${RULES.es[rule]}.`
        : `Un administrador retiró tu reseña de ${book?.title ?? 'un libro'}.`,
    reports: ({ count }) =>
      count === 1
        ? 'Hay 1 denuncia nueva por revisar.'
        : `Hay ${count} denuncias nuevas por revisar.`,
    suggestions: ({ count }) =>
      count === 1
        ? 'Hay 1 sugerencia nueva por revisar.'
        : `Hay ${count} sugerencias nuevas por revisar.`,
    'suggestion-accepted': ({ book }) =>
      `Han aceptado tu sugerencia sobre ${book?.title ?? 'un libro'}.`,
    'suggestion-edited': ({ book }) =>
      `Han aceptado, con cambios, tu sugerencia sobre ${book?.title ?? 'un libro'}.`,
    'suggestion-rejected': ({ book }) =>
      `Han rechazado tu sugerencia sobre ${book?.title ?? 'un libro'}.`,
    'book-shared': ({ book }) => `${book?.title ?? 'Tu libro'} ya está en el catálogo común.`,
    'share-rejected': ({ book }) =>
      `No hemos añadido ${book?.title ?? 'tu libro'} al catálogo común.`,
  },
  en: {
    follow: ({ actor }) =>
      actor ? `${actor.name} follows you.` : 'A reader with a private profile follows you.',
    helpful: ({ count, book }) =>
      count === 1
        ? `1 reader found your review of ${book?.title ?? 'a book'} helpful.`
        : `${count} readers found your review of ${book?.title ?? 'a book'} helpful.`,
    goal: ({ year }) => `You reached your ${year} reading goal!`,
    'review-removed': ({ book, rule }) =>
      rule
        ? `An admin took down your review of ${book?.title ?? 'a book'} because ${RULES.en[rule]}.`
        : `An admin took down your review of ${book?.title ?? 'a book'}.`,
    reports: ({ count }) =>
      count === 1
        ? 'There is 1 new report to review.'
        : `There are ${count} new reports to review.`,
    suggestions: ({ count }) =>
      count === 1
        ? 'There is 1 new suggestion to review.'
        : `There are ${count} new suggestions to review.`,
    'suggestion-accepted': ({ book }) =>
      `Your suggestion about ${book?.title ?? 'a book'} was accepted.`,
    'suggestion-edited': ({ book }) =>
      `Your suggestion about ${book?.title ?? 'a book'} was accepted with changes.`,
    'suggestion-rejected': ({ book }) =>
      `Your suggestion about ${book?.title ?? 'a book'} was turned down.`,
    'book-shared': ({ book }) => `${book?.title ?? 'Your book'} is now in the common catalog.`,
    'share-rejected': ({ book }) =>
      `We did not add ${book?.title ?? 'your book'} to the common catalog.`,
  },
};

export function noticePath(item: InboxItem): string {
  switch (item.kind) {
    case 'follow':
      return '/profile';
    case 'reports':
      return '/admin?tab=reports';
    case 'suggestions':
      return '/review';
    case 'review-removed':
      return '/legal#moderation';
    case 'helpful':
    case 'suggestion-accepted':
    case 'suggestion-edited':
    case 'suggestion-rejected':
    case 'book-shared':
    case 'share-rejected':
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
