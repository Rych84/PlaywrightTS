import { test, expect } from '../../fixtures/fixture-2';

test.describe('login negative', () => {
  test('locked out user cannot log in and sees error banner', async ({
    page,
    loginPage,
  }) => {
    await loginPage.open();
    await loginPage.login('locked_out_user', 'secret_sauce');

    const errorBanner = page.getByTestId('error');
    await expect(errorBanner).toBeVisible();
    await expect(errorBanner).toContainText(
      'Epic sadface: Sorry, this user has been locked out.',
    );

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('inventory-list')).not.toBeVisible();

    await page.getByTestId('error-button').click();
    await expect(errorBanner).not.toBeVisible();
  });
});
