import { expect, test } from '@playwright/test';

test('shared site chrome stays fixed while navigating between page widths', async ({ page }) => {
  await page.goto('/');

  const homeLogoX = (await page.locator('.header .logo').boundingBox())!.x;
  const homeFooterX = (await page.locator('.footer').boundingBox())!.x;

  await page.locator('.header a[href="/about"]').click();
  await expect(page).toHaveURL(/\/about$/);

  const aboutLogoX = (await page.locator('.header .logo').boundingBox())!.x;
  const aboutFooterX = (await page.locator('.footer').boundingBox())!.x;

  expect(aboutLogoX).toBe(homeLogoX);
  expect(aboutFooterX).toBe(homeFooterX);
});

test('narrow phones can read the portfolio and reach every résumé link', async ({ page }) => {
  for (const route of ['/', '/contact', '/resume']) {
    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBe(320);
  }
  for (const link of await page.locator('.resume-contact a').all()) {
    const box = await link.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
  const label = await page.locator('.resume-skill dt').first().boundingBox();
  expect(label!.height).toBeLessThan(50);
});
