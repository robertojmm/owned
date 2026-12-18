import { DUNE, EMMA, IT } from './books.mjs';
import { Device } from './device';
import { expect, test } from './reader';

test('what changes on a device reaches the other', async ({ phone, tablet }) => {
  await phone.own(DUNE.isbn);
  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);

  await tablet.open('owned');
  await expect(tablet.page.getByText(DUNE.title, { exact: true }).first()).toBeVisible();
  await tablet.disown(DUNE.isbn);
  await expect.poll(() => tablet.keptOnServer('owned')).toEqual([]);

  await phone.open('owned');
  await expect(phone.page.getByText('Aún no has añadido ningún libro')).toBeVisible();
});

test('the latest decision wins, whoever comes back first', async ({ phone, tablet }) => {
  await phone.goOffline();
  await tablet.goOffline();
  await phone.own(DUNE.isbn);
  await phone.disown(DUNE.isbn);
  await tablet.own(DUNE.isbn);

  await tablet.goOnline();
  await expect.poll(() => tablet.keptOnServer('owned')).toEqual([DUNE.isbn]);
  const sent = phone.page.waitForResponse('**/api/v1/sync/push');
  await phone.goOnline();
  await sent;

  expect(await phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
  await phone.open('owned');
  await expect(phone.page.getByText(DUNE.title, { exact: true }).first()).toBeVisible();
});

test('both devices can come back at the same time', async ({ phone, tablet }) => {
  await Promise.all([phone.goOffline(), tablet.goOffline()]);
  await Promise.all([phone.own(DUNE.isbn), tablet.own(DUNE.isbn)]);
  await Promise.all([phone.own(EMMA.isbn), tablet.own(IT.isbn)]);
  await Promise.all([phone.goOnline(), tablet.goOnline()]);

  const all = [DUNE.isbn, EMMA.isbn, IT.isbn].sort();
  await expect.poll(() => phone.keptOnServer('owned')).toEqual(all);

  for (const device of [phone, tablet]) {
    await expect(device.unsent).toHaveCount(0);
    await device.open('owned');
    for (const { title } of [DUNE, EMMA, IT]) {
      await expect(device.page.getByText(title, { exact: true }).first()).toBeVisible();
    }
  }
});

test('tells when another device made a change impossible', async ({ phone, tablet }) => {
  await phone.goOffline();
  await phone.want(DUNE.isbn);
  await tablet.own(DUNE.isbn);
  await expect.poll(() => tablet.keptOnServer('owned')).toEqual([DUNE.isbn]);

  await phone.goOnline();
  const notice = phone.page.getByRole('alert').filter({ hasText: 'No hemos podido guardar' });
  await expect(notice).toContainText('ya lo tienes en tu colección');
  await notice.getByRole('button', { name: 'Entendido' }).click();

  await expect(notice).toHaveCount(0);
  expect(await phone.keptOnServer('wanted')).toEqual([]);
});

test('a device whose clock is a day ahead loses nothing, nor always wins', async ({
  browser,
  reader,
  tablet,
}) => {
  const ahead = await Device.open(browser, reader, { clockAheadInMs: 86_400_000 });
  await ahead.own(DUNE.isbn);
  await expect.poll(() => ahead.keptOnServer('owned')).toEqual([DUNE.isbn]);

  await tablet.open('owned');
  await tablet.disown(DUNE.isbn);
  await expect.poll(() => tablet.keptOnServer('owned')).toEqual([]);
  await ahead.close();
});
