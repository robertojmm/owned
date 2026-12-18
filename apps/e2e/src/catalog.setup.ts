import { BOOKS } from './books.mjs';
import { expect, test as setup } from './reader';

setup('the catalog knows the books', async ({ phone }) => {
  for (const { isbn, title } of BOOKS) {
    await expect(async () => {
      await phone.page.goto(`/books/${isbn}`);
      await expect(phone.page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    }).toPass({ timeout: 20_000 });
  }
});
