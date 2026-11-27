// fixtures/index.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';   // the class


export const test = base.extend<{ loginPage: LoginPage}>({
  //                              ^ fixture name   ^ its type (the class)
  loginPage: async ({ page }, use) => {
    const instance = new LoginPage(page);          // create the object
    await use(instance);                           // pass it to the test
  },
});

 export { expect } from '@playwright/test';