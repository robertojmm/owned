import type { Browser, BrowserContext, Locator, Page } from '@playwright/test';

type List = 'owned' | 'wanted';

const LISTS = { owned: 'Mi colección', wanted: 'Mis deseos' };
const SYNC = '**/api/v1/sync/**';

export class Device {
  private constructor(
    readonly context: BrowserContext,
    readonly page: Page,
  ) {}

  static async open(
    browser: Browser,
    reader: { username: string; password: string },
    { clockAheadInMs = 0 } = {},
  ): Promise<Device> {
    const context = await browser.newContext();

    if (clockAheadInMs) {
      await context.clock.setSystemTime(Date.now() + clockAheadInMs);
    }

    const device = new Device(context, await context.newPage());
    await device.signIn(reader);

    return device;
  }

  async signIn({ username, password }: { username: string; password: string }): Promise<void> {
    await this.page.goto('/');
    await this.page.getByRole('link', { name: 'Ya tengo cuenta' }).click();
    await this.page.locator('input[name=username]').fill(username);
    await this.page.locator('input[name=password]').fill(password);
    await this.page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await this.page.getByText('¿Ya lo tienes?').waitFor();
    await this.page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await this.open('wanted');
    await this.open('owned');
  }

  async open(list: List, page = this.page): Promise<void> {
    await page.goto(`/${list}`);
    await page.getByRole('heading', { name: LISTS[list] }).waitFor();
    await page
      .getByRole('status')
      .filter({ hasText: /\d+ libro/ })
      .first()
      .waitFor();
  }

  async change(isbn: string, button: string, page = this.page): Promise<void> {
    await page.goto(`/books/${isbn}`);
    const action = page.getByRole('button', { name: button, exact: true });
    await action.click();
    await action.waitFor({ state: 'hidden' });
  }

  own(isbn: string, page?: Page): Promise<void> {
    return this.change(isbn, 'Añadir a mi colección', page);
  }

  disown(isbn: string): Promise<void> {
    return this.change(isbn, 'Quitar de mi colección');
  }

  want(isbn: string): Promise<void> {
    return this.change(isbn, 'Quiero esta edición');
  }

  get unsent(): Locator {
    return this.page.getByText('por enviar');
  }

  async goOffline(): Promise<void> {
    await this.context.setOffline(true);
  }

  async goOnline(): Promise<void> {
    await this.context.setOffline(false);
  }

  async blockSync(): Promise<void> {
    await this.context.route(SYNC, route => route.abort());
  }

  async unblockSync(): Promise<void> {
    await this.context.unroute(SYNC);
  }

  async loseNextAnswer(): Promise<{ sentCount: () => number }> {
    let sentCount = 0;

    await this.context.route('**/api/v1/sync/push', async route => {
      sentCount += 1;

      if (sentCount === 1) {
        await route.fetch();
        await route.abort();
      } else {
        await route.continue();
      }
    });

    return { sentCount: () => sentCount };
  }

  async holdPull(): Promise<() => void> {
    let release = () => {};
    const held = new Promise<void>(resolve => {
      release = resolve;
    });

    await this.context.route('**/api/v1/sync/pull*', async route => {
      await held;
      await route.continue();
    });

    return release;
  }

  async holdNextPushUntilItFails(): Promise<() => void> {
    let fail = () => {};
    const held = new Promise<void>(resolve => {
      fail = resolve;
    });

    await this.context.route(
      '**/api/v1/sync/push',
      async route => {
        await held;
        await route.abort();
      },
      { times: 1 },
    );

    return fail;
  }

  async keptOnServer(list: List): Promise<string[]> {
    const answer = await this.context.request.get(`/api/v1/collection/${list}-books`);
    const books: { entries: { isbn?: string }[] }[] = await answer.json();

    return books.flatMap(({ entries }) => entries.map(({ isbn }) => isbn ?? '')).sort();
  }

  async close(): Promise<void> {
    await this.context.close();
  }
}
