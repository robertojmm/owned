import assert from 'node:assert/strict';
import { test } from 'node:test';

import { UserId } from '@owned/shared-kernel';

import { InvalidAvatarException } from '../exceptions/invalid-avatar.exception';
import { InvalidRatingException } from '../exceptions/invalid-rating.exception';
import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { AVATAR_STYLES, Avatar } from './avatar.value-object';
import { Rating } from './rating.value-object';
import { ReadingDate } from './reading-date.value-object';

test('a rating goes from one to five whole stars', () => {
  for (const value of [1, 2, 3, 4, 5]) {
    assert.equal(Rating.fromNumber(value).toPrimitives(), value);
  }
  for (const value of [0, 6, -1, 3.5, Number.NaN]) {
    assert.throws(() => Rating.fromNumber(value), InvalidRatingException);
  }
});

test('a reading date is a day of the calendar', () => {
  assert.equal(ReadingDate.fromString('2024-02-29').toPrimitives(), '2024-02-29');

  for (const value of ['2025-02-29', '2026-13-01', '2026-1-1', '2026-12-19T00:00:00Z', '']) {
    assert.throws(() => ReadingDate.fromString(value), InvalidReadingDatesException);
  }
});

test('an avatar is one of the known styles, drawn from a short seed', () => {
  assert.deepEqual(Avatar.create('notionists', 'k3x9_A-').toPrimitives(), {
    style: 'notionists',
    seed: 'k3x9_A-',
  });

  for (const [style, seed] of [
    ['bottts', 'abc'],
    ['lorelei', ''],
    ['lorelei', 'a b'],
    ['lorelei', 'x'.repeat(65)],
    ['lorelei', '<svg>'],
  ]) {
    assert.throws(() => Avatar.create(style ?? '', seed ?? ''), InvalidAvatarException);
  }
});

test('the avatar a reader starts with is always the same, and differs between readers', () => {
  const first = Avatar.byDefault(UserId.fromString(userIdOf(1)));
  const avatars = Array.from({ length: 50 }, (_, index) =>
    Avatar.byDefault(UserId.fromString(userIdOf(index))).toPrimitives(),
  );

  assert.deepEqual(
    first.toPrimitives(),
    Avatar.byDefault(UserId.fromString(userIdOf(1))).toPrimitives(),
  );
  assert.equal(new Set(avatars.map(({ seed }) => seed)).size, avatars.length);
  assert.deepEqual(new Set(avatars.map(({ style }) => style)), new Set(AVATAR_STYLES));
  assert.ok(avatars.every(({ style, seed }) => Avatar.create(style, seed)));
});

function userIdOf(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}
