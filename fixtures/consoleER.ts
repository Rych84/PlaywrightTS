import {test as base} from '@playwright/test';

export const test = base.extend<{}>({
    page: async ({ page }, use) => { 
        page.on('console', data => {
            if (data.type() === 'error') {
                console.log(`Console error: ${data.text()}`);
            }
        });
    await use(page);
    }
});