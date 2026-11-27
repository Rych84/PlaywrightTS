import { test as base, expect } from './index';

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('https://events.backtrace.io/**', route =>
      route.fulfill({ status: 204 }),
    );

    const errors: string[] = [];
    page.on('response', data => {
      if (data.status() === 500) {
        errors.push(`500 error on: ${data.status()} ${data.url()}`);
      }
    });

    await use(page);

    expect(errors, `There were console errors: ${errors.join('\n')}`).toEqual([]);
  },
});

export { expect } from '@playwright/test';