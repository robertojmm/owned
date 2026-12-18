import { DUNE } from './books.mjs';
import { expect, newUsername, test } from './reader';

test('a change whose answer was lost is sent again, and counts once', async ({ phone }) => {
  const push = await phone.loseNextAnswer();
  await phone.own(DUNE.isbn);
  await expect(phone.page.getByText('Tienes 1 cambio por enviar')).toBeVisible();
  expect(await phone.keptOnServer('owned')).toEqual([DUNE.isbn]);

  await phone.page.getByRole('button', { name: 'Reintentar' }).click();
  await expect.poll(push.sentCount).toBe(2);
  await expect(phone.unsent).toHaveCount(0);
  expect(await phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
});

test('keeps the changes while the server does not answer', async ({ phone }) => {
  await phone.blockSync();
  await phone.own(DUNE.isbn);
  await expect(phone.page.getByText('está guardado en este dispositivo')).toBeVisible();
  await phone.page.reload();
  await expect(phone.page.getByText('Ya lo tienes')).toBeVisible();
  expect(await phone.keptOnServer('owned')).toEqual([]);

  await phone.unblockSync();
  await phone.page.reload();
  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
  await expect(phone.unsent).toHaveCount(0);
});

test('a change made while the app is still synchronising is sent too', async ({ phone }) => {
  const release = await phone.holdPull();
  const isPulling = phone.page.waitForRequest('**/api/v1/sync/pull*');
  await phone.page.goto(`/books/${DUNE.isbn}`);
  await isPulling;
  await phone.page.getByRole('button', { name: 'Añadir a mi colección' }).click();
  await expect(phone.page.getByRole('button', { name: 'Quitar de mi colección' })).toBeVisible();
  release();

  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
});

test('tries again at once when the connection is back during a failing attempt', async ({
  phone,
}) => {
  const fail = await phone.holdNextPushUntilItFails();
  const isPushing = phone.page.waitForRequest('**/api/v1/sync/push');
  await phone.own(DUNE.isbn);
  await isPushing;
  await phone.goOffline();
  await expect(phone.page.getByText('Sin conexión')).toBeVisible();
  await phone.goOnline();
  await expect(phone.page.getByText('Sin conexión')).toHaveCount(0);
  fail();

  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
});

test('an expired session loses no change', async ({ phone, reader }) => {
  await phone.goOffline();
  await phone.own(DUNE.isbn);
  await expect(phone.page.getByText('Tienes 1 cambio por enviar')).toBeVisible();

  await phone.context.clearCookies();
  await phone.goOnline();
  await phone.signIn(reader);

  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
  await expect(phone.page.getByText(DUNE.title, { exact: true }).first()).toBeVisible();
});

test('warns before losing changes, and leaves nothing for the next reader', async ({
  phone,
  request,
}) => {
  const { page } = phone;
  await phone.blockSync();
  await phone.own(DUNE.isbn);
  await expect(phone.unsent).toBeVisible();

  await page.goto('/more');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByText('Si cierras sesión, se perderá')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión igualmente' }).click();
  await expect(page.getByRole('link', { name: 'Crear una cuenta' })).toBeVisible();

  const next = { username: newUsername(), password: 'Password1234!' };
  await request.post('/api/auth/sign-up/email', {
    data: { ...next, name: next.username, email: `${next.username}@no-email.invalid` },
  });
  await phone.unblockSync();
  await phone.signIn(next);

  await expect(page.getByText('Aún no has añadido ningún libro')).toBeVisible();
  await expect(phone.unsent).toHaveCount(0);
});
