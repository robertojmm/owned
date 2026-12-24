import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sectionOf, tabOf } from './sections';

test('tells the section of each page', () => {
  assert.equal(sectionOf('/', ''), 'home');
  assert.equal(sectionOf('/books/9788466356961', ''), 'home');
  assert.equal(sectionOf('/owned', '?q=dune'), 'owned');
  assert.equal(sectionOf('/wanted', ''), 'wanted');
  assert.equal(sectionOf('/more', ''), 'more');
  assert.equal(sectionOf('/profile', ''), 'more');
  assert.equal(sectionOf('/about', ''), 'more');
  assert.equal(sectionOf('/pending', ''), 'pending');
  assert.equal(sectionOf('/admin', '?tab=readers'), 'admin');
  assert.equal(sectionOf('/review', '?tab=catalog'), 'review');
  assert.equal(sectionOf('/books/new', '?isbn=1'), 'manual');
  assert.equal(sectionOf('/scan', '?mode=many'), 'many');
  assert.equal(sectionOf('/scan', ''), undefined);
  assert.equal(sectionOf('/sign-in', ''), undefined);
});

test('lights the tab of More for what it holds', () => {
  assert.equal(tabOf('manual'), 'more');
  assert.equal(tabOf('many'), 'more');
  assert.equal(tabOf('pending'), 'more');
  assert.equal(tabOf('admin'), 'more');
  assert.equal(tabOf('review'), 'more');
  assert.equal(sectionOf('/readers', ''), 'readers');
  assert.equal(tabOf('readers'), 'more');
  assert.equal(sectionOf('/notifications', ''), 'notifications');
  assert.equal(tabOf('notifications'), 'more');
  assert.equal(tabOf('owned'), 'owned');
  assert.equal(tabOf(undefined), undefined);
});
