import { Locator, Page } from '@playwright/test';

export class CheckoutPage {

    firstName: Locator;
    lastName: Locator;
    zipCode: Locator;
    continueButton: Locator;
    finishButton: Locator;

    constructor(private  page: Page) { 
            this.firstName = page.getByPlaceholder('First Name');
            this.lastName = page.getByPlaceholder('Last Name');
            this.zipCode = page.getByPlaceholder('Zip/Postal Code');
            this.continueButton = page.getByRole('button', { name: 'Continue' });
            this.finishButton = page.getByRole('button', { name: 'Finish' });
    }

}