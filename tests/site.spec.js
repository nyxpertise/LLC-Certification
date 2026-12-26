const { test, expect } = require('@playwright/test');

for (const width of [390, 768, 1440]) {
  for (const url of ['/', '/verifiez-la-validite-de-votre-certificat/']) {
    test(`${url} loads locally at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const failures = [];
      page.on('pageerror', e => failures.push(e.message));
      page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`); });
      await page.route('**/*', route => {
        if (!route.request().url().startsWith('http://localhost:3000')) {
          failures.push(`External request: ${route.request().url()}`);
          return route.abort();
        }
        return route.continue();
      });
      await page.goto(url, { waitUntil: 'networkidle' });
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('.siteleads-button')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await page.locator('img').evaluateAll(images => images.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
      expect(failures).toEqual([]);
    });
  }
}

test('desktop navigation opens the local certificate page', async ({ page }) => {
  await page.goto('/');
  await page.locator('.h-main-menu a').click();
  await expect(page).toHaveURL(/\/verifiez-la-validite-de-votre-certificat\/index.html$/);
  await expect(page.locator('[name="s"]')).toBeVisible();
});

test('mobile menu opens and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.h-hamburger-button').click();
  const menu = page.locator('.h-offcanvas-panel');
  await expect(menu).toBeVisible();
  await menu.locator('.h-menu-accordion a').click();
  await expect(page.locator('[name="s"]')).toBeVisible();
});

test('contact widget toggles and supports Escape', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('.siteleads-button');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.siteleads-channel__email')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('contact form validates and explains its local status', async ({ page }) => {
  await page.goto('/');
  await page.locator('.wpcf7-submit').click();
  await expect(page.locator('.local-form-status')).toHaveCount(0);
  await page.locator('[name="your-name"]').fill('Test local');
  await page.locator('[name="your-email"]').fill('test@example.com');
  await page.locator('[name="your-subject"]').fill('Test du formulaire');
  await page.locator('.wpcf7-submit').click();
  await expect(page.locator('.local-form-status')).toContainText('n’a pas été envoyé');
});

test('certificate form never invents a verification result', async ({ page }) => {
  await page.goto('/verifiez-la-validite-de-votre-certificat/');
  await page.locator('[name="s"]').fill('DEMO-123');
  await page.locator('.search-submit').click();
  await expect(page.locator('.local-form-status')).toContainText('Aucun certificat n’a été vérifié');
});
