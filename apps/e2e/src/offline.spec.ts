import { DUNE, EMMA, UNKNOWN_ISBN } from './books.mjs';
import { expect, test } from './reader';

test('adds and removes books without a connection, and sends it all once it is back', async ({
  phone,
  tablet,
}) => {
  const { page } = phone;
  await tablet.own(DUNE.isbn);
  await expect.poll(() => tablet.keptOnServer('owned')).toEqual([DUNE.isbn]);
  await phone.open('owned');
  await expect(page.getByText(DUNE.title, { exact: true }).first()).toBeVisible();

  await phone.goOffline();
  await phone.disown(DUNE.isbn);
  await phone.own(UNKNOWN_ISBN);
  await phone.want(EMMA.isbn);
  await expect(page.getByText('Tienes 3 cambios por enviar')).toBeVisible();

  await phone.open('owned');
  await expect(page.getByText(UNKNOWN_ISBN)).toBeVisible();
  await expect(page.getByText(DUNE.title, { exact: true })).toHaveCount(0);

  await phone.goOnline();
  await expect.poll(() => phone.keptOnServer('owned')).toEqual([UNKNOWN_ISBN]);
  await expect.poll(() => phone.keptOnServer('wanted')).toEqual([EMMA.isbn]);
  await expect(phone.unsent).toHaveCount(0);

  await tablet.open('wanted');
  await expect(tablet.page.getByText(EMMA.title, { exact: true }).first()).toBeVisible();
});

test('scans a book offline and tells it is owned', async ({ phone }) => {
  const { page } = phone;
  await phone.own(DUNE.isbn);
  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn]);
  await phone.open('owned');
  await expect(page.getByText(DUNE.title, { exact: true }).first()).toBeVisible();
  await page.addInitScript(showBarcode, DUNE.isbn);

  await phone.goOffline();
  await page.goto('/scan');

  await expect(page.getByRole('heading', { name: DUNE.title, exact: true })).toBeVisible();
  await expect(page.getByText('Ya lo tienes')).toBeVisible();
});

test('two tabs share one queue', async ({ phone }) => {
  const otherTab = await phone.context.newPage();
  await otherTab.goto('/owned');
  await phone.goOffline();
  await Promise.all([phone.own(DUNE.isbn), phone.own(EMMA.isbn, otherTab)]);

  await expect(phone.page.getByText('Tienes 2 cambios por enviar')).toBeVisible();
  await expect(otherTab.getByText('Tienes 2 cambios por enviar')).toBeVisible();

  await phone.goOnline();
  await expect.poll(() => phone.keptOnServer('owned')).toEqual([DUNE.isbn, EMMA.isbn].sort());
  await expect(phone.unsent).toHaveCount(0);
  await expect(otherTab.getByText('por enviar')).toHaveCount(0);
});

function showBarcode(isbn: string) {
  const LEFT = '0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011';
  const PARITIES = 'LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL';
  const codes = LEFT.split(' ');
  const digits = [...isbn].map(Number);
  const parity = PARITIES.split(' ')[digits[0]];
  const flip = (code: string) => code.replace(/./g, bit => String(1 - Number(bit)));
  const left = digits
    .slice(1, 7)
    .map((digit, index) =>
      parity[index] === 'L' ? codes[digit] : [...flip(codes[digit])].reverse().join(''),
    );
  const right = digits.slice(7).map(digit => flip(codes[digit]));
  const bars = `101${left.join('')}01010${right.join('')}101`;

  navigator.mediaDevices.getUserMedia = async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
    const pen = canvas.getContext('2d') as CanvasRenderingContext2D;

    setInterval(() => {
      pen.fillStyle = 'white';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.fillStyle = 'black';
      for (const [index, bar] of [...bars].entries()) {
        if (bar === '1') {
          pen.fillRect(450 + index * 4, 260, 4, 200);
        }
      }
    }, 50);

    return canvas.captureStream(20);
  };
}
