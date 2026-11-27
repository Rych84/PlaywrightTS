import { test, expect } from '../../fixtures/fixture-2';

test.describe('inventory and cart', () => {
  /*
   * ============================================================================
   * TEST 1: WebKit Divergence — Native <select> UA Stylesheet (border-radius)
   * ============================================================================
   *
   * 1. HOW TO FIND IT (Debugging Steps):
   *    - Reproduce on WebKit only with trace recording enabled:
   *        npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=webkit --trace=on -g "sort inventory and verify dropdown control styling"
   *    - Compare against Chromium and Firefox baselines to confirm engine-specific CSS:
   *        npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=chromium --project=firefox -g "sort inventory and verify dropdown control styling"
   *    - Open the trace zip in Trace Viewer:
   *        npx playwright show-trace test-results/e2e-inventory-and-cart-*-webkit/trace.zip
   *      In Trace Viewer, notice that:
   *        a) `selectOption('za')`, `toHaveValue('za')`, and the sorted first product
   *           (`Test.allTheThings() T-Shirt (Red)`) all PASS — the failure is purely on
   *           `expect(sortSelect).toHaveCSS('border-radius', '0px')` receiving `'5px'`.
   *    - Debug the computed style source in Playwright Inspector + WebKit Web Inspector:
   *        PWDEBUG=1 npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=webkit -g "sort inventory and verify dropdown control styling"
   *      In DevTools Console, inspect the cascade on the `<select>` element:
   *        const s = getComputedStyle(document.querySelector('[data-test="product-sort-container"]'));
   *        ({ appearance: s.appearance, borderRadius: s.borderRadius });
   *      In WebKit Web Inspector -> Styles -> Computed -> `border-radius`, expand the trace
   *      to see `5px` originating from WebKit's **User Agent Stylesheet** (`select`), whereas
   *      Chromium and Firefox compute `0px`.
   *
   * 2. STEPS TO FIX IT:
   *    - Option A (Recommended in E2E tests — decouple from native UA widget geometry):
   *      Remove the brittle `await expect(sortSelect).toHaveCSS('border-radius', '0px');`
   *      assertion on the un-reset native `<select>` control, and instead assert the
   *      functional contract + wrapper styling or visibility:
   *        await expect(sortSelect).toBeVisible();
   *        await expect(page.locator('.select_container')).toHaveCSS('border-radius', '0px');
   *    - Option B (If verifying a custom CSS fix in the app under test):
   *      Ensure the stylesheet resets `appearance: none; -webkit-appearance: none; border-radius: 0;`
   *      on `.product_sort_container` before asserting `toHaveCSS('border-radius', '0px')`.
   *
   * 3. WHY THIS NEEDS TO BE DONE THAT WAY:
   *    - SauceDemo's `.product_sort_container` (`<select>`) keeps `appearance: auto`
   *      (it never sets `appearance: none` / `-webkit-appearance: none`).
   *    - Under `appearance: auto`, WebKit's User-Agent stylesheet applies native Aqua/macOS-style
   *      `menulist` control metrics (`border-radius: 5px`), whereas Blink (Chromium) and
   *      Gecko (Firefox) resolve the same `<select>` box model to `border-radius: 0px`.
   *    - Asserting pixel/UA-owned CSS properties on native form controls without an explicit
   *      CSS appearance reset couples the test to engine-specific UA defaults; checking
   *      the non-native `.select_container` wrapper or functional sort state tests the
   *      application's actual CSS/behavior rather than WebKit's UA widget defaults.
   *
   * 4. OUTCOME:
   *    - Deterministic cross-browser execution where sorting and styling assertions pass
   *      across Chromium, Firefox, and WebKit with zero browser-specific conditionals.
   */
  test('sort inventory and verify dropdown control styling', async ({
    page,
    loginPage,
  }) => {
    await loginPage.open();
    // performance_glitch_user introduces an artificial ~5s login delay;
    // Playwright's auto-waiting assertions absorb the delay without fixed sleeps.
    await loginPage.login('performance_glitch_user', 'secret_sauce');
    await expect(page).toHaveURL(/inventory\.html/);

    const sortSelect = page.getByTestId('product-sort-container');
    await sortSelect.selectOption('za');

    await expect(sortSelect).toHaveValue('za');
    await expect(page.getByTestId('inventory-item-name').first()).toHaveText(
      'Test.allTheThings() T-Shirt (Red)',
    );
    await expect(sortSelect).toHaveCSS('border-radius', '0px');
  });

  /*
   * ============================================================================
   * TEST 2: WebKit Divergence — Anchor (<a>) Link Exclusion During Tab Traversal
   * ============================================================================
   *
   * 1. HOW TO FIND IT (Debugging Steps):
   *    - Reproduce on WebKit only with trace recording enabled:
   *        npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=webkit --trace=on -g "open product details via keyboard tab"
   *    - Confirm Chromium and Firefox pass the identical test:
   *        npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=chromium --project=firefox -g "open product details via keyboard tab"
   *    - Inspect the trace in Trace Viewer:
   *        npx playwright show-trace test-results/e2e-inventory-and-cart-*-webkit/trace.zip
   *      Look closely at:
   *        a) Actionability log: `sortSelect.focus()`, `keyboard.press('Tab')`, and
   *           `keyboard.press('Enter')` all succeed without errors, yet
   *           `expect(page).toHaveURL(/inventory-item\.html\?id=4/)` fails on `/inventory.html`.
   *        b) DOM Snapshot after `Enter`: unexpectedly, the shopping cart badge changes
   *           to `1` and the Backpack button switches to `Remove` — proving `Enter`
   *           activated `<button id="add-to-cart-sauce-labs-backpack">` instead of the link!
   *    - Debug live focus state with Playwright Inspector:
   *        PWDEBUG=1 npx playwright test tests/e2e/inventory-and-cart.spec.ts --project=webkit -g "open product details via keyboard tab"
   *      Step just past `await page.keyboard.press('Tab')` and evaluate in DevTools Console:
   *        document.activeElement
   *      On Chromium/Firefox: `activeElement` is `<a id="item_4_img_link">` (Sauce Labs Backpack link).
   *      On WebKit: `activeElement` is `<button id="add-to-cart-sauce-labs-backpack">`, because
   *      WebKit skipped both `<a>` product links (`#item_4_img_link` and `#item_4_title_link`).
   *
   * 2. STEPS TO FIX IT:
   *    - Replace the brittle `focus()` + `Tab` + `Enter` traversal sequence with an explicit
   *      semantic click on the product link:
   *        await page.getByTestId('inventory-item-name').first().click();
   *    - Remove:
   *        await page.getByTestId('product-sort-container').focus();
   *        await page.keyboard.press('Tab');
   *        await page.keyboard.press('Enter');
   *    - Keep the `/inventory-item\.html\?id=4/` URL assertion and `Back to products` check.
   *
   * 3. WHY THIS NEEDS TO BE DONE THAT WAY:
   *    - By default (matching Safari's `Press Tab to highlight each item on a webpage` = OFF),
   *      WebKit's sequential focus navigation (`tabsToLinks` / `isKeyboardFocusable`) only visits
   *      form controls (`<input>`, `<select>`, `<button>`, `<textarea>`) on `Tab` and skips
   *      `<a href>` hyperlinks unless `Option+Tab` (macOS) or Full Keyboard Access is enabled.
   *    - Blink (Chromium) and Gecko (Firefox) include `<a href>` elements in the standard `Tab`
   *      order by default, so `Tab` from `<select data-test="product-sort-container">` lands on
   *      `<a id="item_4_img_link">` there, whereas WebKit jumps straight past the anchor links
   *      to the next form button (`#add-to-cart-sauce-labs-backpack`).
   *    - Using `page.getByTestId('inventory-item-name').first().click()` targets the exact
   *      product link through Playwright's actionability checks and dispatches a real pointer
   *      click independent of browser-engine `Tab`-order policies.
   *
   * 4. OUTCOME:
   *    - Deterministic cross-browser execution where product-detail navigation passes across
   *      Chromium, Firefox, and WebKit without browser-specific conditionals (`browserName`).
   */
  test('open product details via keyboard tab from sort dropdown', async ({
    page,
    loginPage,
  }) => {
    await loginPage.open();
    await loginPage.login('standard_user', 'secret_sauce');
    await expect(page).toHaveURL(/inventory\.html/);

    await page.getByTestId('product-sort-container').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
    await expect(page.getByRole('button', { name: 'Back to products' })).toBeVisible();
  });
});
