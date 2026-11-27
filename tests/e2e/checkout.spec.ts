import { test, expect } from '../../fixtures/fixture-2';
import {CheckoutPage} from '../../pages/checkout.page';
test.describe('checkout', () => {
    test.beforeEach(async ({ loginPage }) => {
        await loginPage.open();
        await loginPage.login('standard_user', 'secret_sauce');
    });

    test('buy a backpack', async ({ page }) => {
        const item = page.getByTestId('inventory-item')
            .filter({ hasText: 'Sauce Labs Backpack' });
        await item.getByRole('button', { name: 'Add to cart' }).click();
        await expect(page.getByTestId('shopping-cart-badge'))
            .toHaveText('1');
        await page.getByTestId('shopping-cart-link').click();
        await page.getByRole('button', { name: 'Checkout' }).click();
        const checkoutPage = new CheckoutPage(page);
        await checkoutPage.firstName.fill('Richard');
        await checkoutPage.lastName.fill('Tester');
        await checkoutPage.zipCode.fill('00-001');
        await checkoutPage.continueButton.click();
        await checkoutPage.finishButton.click();
        await expect(page.getByRole('heading',
            { name: 'Thank you for your order!' })).toBeVisible();
    });
});