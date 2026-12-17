import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvalidIsbnException } from '../exceptions/invalid-isbn.exception';
import { Isbn } from './isbn.value-object';

describe('Isbn', () => {
  test('accepts ISBN-13 with either prefix', () => {
    for (const isbn of ['9788468471525', '9788411017008', '9791370136383']) {
      assert.equal(Isbn.fromString(isbn).toPrimitives(), isbn);
    }
  });

  test('turns ISBN-10 into ISBN-13', () => {
    for (const [isbn10, isbn13] of [
      ['8468471526', '9788468471525'],
      ['8411017001', '9788411017008'],
      ['849167716X', '9788491677161'],
      ['841101505X', '9788411015059'],
    ]) {
      assert.equal(Isbn.fromString(isbn10).toPrimitives(), isbn13);
    }
  });

  test('ignores separators and the case of the check digit', () => {
    for (const text of [
      '978-84-9167-716-1',
      ' 978 84 9167 716 1 ',
      '978–84–9167–716–1',
      '84-9167-716-x',
    ]) {
      assert.equal(Isbn.fromString(text).toPrimitives(), '9788491677161');
    }
  });

  test('is the same whichever way it was written', () => {
    const isbn = Isbn.fromString('9788491677161');

    assert.ok(isbn.isEqualTo(Isbn.fromString('84-9167-716-X')));
    assert.ok(!isbn.isEqualTo(Isbn.fromString('9788468471525')));
  });

  test('rejects any single wrong digit', () => {
    for (const isbn of ['9788468471525', '8468471526']) {
      for (let index = 0; index < isbn.length; index++) {
        for (const digit of '0123456789') {
          const changed = isbn.slice(0, index) + digit + isbn.slice(index + 1);

          if (changed !== isbn) {
            assert.throws(() => Isbn.fromString(changed), InvalidIsbnException, changed);
          }
        }
      }
    }
  });

  test('rejects valid barcodes that are not of a book', () => {
    const barcodes = {
      product: '5901234123457',
      periodical: '9771234567003',
      sheetMusic: '9790060115615',
    };

    for (const barcode of Object.values(barcodes)) {
      assert.throws(() => Isbn.fromString(barcode), InvalidIsbnException);
    }
  });

  test('rejects anything else', () => {
    for (const text of [
      '',
      'It',
      '978846847152',
      '97884684715255',
      '97884684715X5',
      'X468471526',
    ]) {
      assert.throws(() => Isbn.fromString(text), {
        name: 'InvalidIsbnException',
        message: `Invalid ISBN: '${text}'`,
      });
    }
  });
});
