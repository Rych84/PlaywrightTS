
import { Page, Locator, expect } from '@playwright/test';

export class CartPage {
  readonly checkoutButton: Locator;
  readonly total: Locator;

  constructor(private readonly page: Page) {
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
    this.total = page.getByTestId('cart-total');
  }

  async open() {
    await this.page.goto('/cart');
  }

  async expectTotal(amount: string) {
    await expect(this.total).toHaveText(amount);
  }

  async checkout() {
    await this.checkoutButton.click();
  }
}