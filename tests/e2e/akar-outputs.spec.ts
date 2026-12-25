import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const drawings = readdirSync('public/akar/ink')
  .filter((file) => file.endsWith('.svg'))
  .sort();

test('the article lives in the blog and each drawing links to its credited SVG', async ({
  page,
}) => {
  await page.goto('/blog');
  await page.getByRole('link', { name: /How Much Can You Take Away From a Flower/ }).click();
  await expect(page).toHaveURL(/\/blog\/akar$/);
  await expect(page.getByRole('link', { name: 'Blog', exact: true }).first()).toHaveAttribute(
    'aria-current',
    'page'
  );
  await expect(page.locator('article.blog-post figure')).toHaveCount(2);
  const photos = await page
    .locator('article.blog-post figure img:not(.ink)')
    .evaluateAll((images) => images.map((image) => image.getAttribute('src') ?? ''));
  expect(photos).toHaveLength(4);
  for (const src of photos) {
    const [path, version] = src.split('?v=');
    const hash = createHash('sha256')
      .update(readFileSync('public' + path))
      .digest('hex');
    expect(version, path).toBe(hash.slice(0, 12));
  }
  await expect(
    page.locator('main canvas, main form, main select, main [href*="compose"]')
  ).toHaveCount(0);

  const buttons = page.locator('.akar-grid > button');
  await expect(buttons).toHaveCount(116);
  const ids = await buttons.evaluateAll((nodes) => nodes.map((n) => n.id));
  expect(ids.map((id) => id + '.svg').sort()).toEqual(drawings);
  const targets = await page.locator('.akar [popover]').evaluateAll((dialogs) =>
    dialogs.map((dialog) => ({
      file: dialog.querySelector('a[download]')?.getAttribute('href')?.split('?')[0],
      sources: dialog.querySelectorAll('p > a[href^="https://"]').length,
    }))
  );
  expect(targets.map((target) => target.file).sort()).toEqual(
    ids.map((id) => '/akar/ink/' + id + '.svg').sort()
  );
  expect(targets.every(({ sources }) => sources >= 2)).toBe(true);
  await page.locator('.akar nav').getByText('Geometry').click();
  await expect(page.locator('#pattern')).toBeInViewport();
  const star = page.locator('#quilt-star');
  await star.focus();
  await page.keyboard.press('Enter');
  const detail = page.getByRole('dialog', { name: 'Quilt star' });
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('Minneapolis Institute of Art');
  await expect(detail).toContainText('Honolulu Museum of Art');
  const file = page.waitForEvent('download');
  await detail.getByText('Download SVG').click();
  const download = await file;
  expect(download.suggestedFilename()).toBe('akar-quilt-star.svg');
  expect(readFileSync(await download.path())).toEqual(
    readFileSync('public/akar/ink/quilt-star.svg')
  );
  await page.keyboard.press('Escape');
  await expect(star).toBeFocused();
  await expect(page.locator('article a[href*=".zip" i]')).toHaveCount(0);
});

test.describe('static mobile article', () => {
  test.use({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
    colorScheme: 'dark',
  });
  test('reading, browsing and source links work without scripts or a canvas', async ({ page }) => {
    const assets = new Set<string>();
    page.on('request', (request) => assets.add(new URL(request.url()).pathname));
    await page.goto('/blog/akar');
    await expect(page.locator('main h1')).toHaveText('How Much Can You Take Away From a Flower?');
    await expect(page.locator('.post-subtitle')).toHaveText('Ākār, 116 shapes in one ink');
    await expect(page.locator('figure img')).toHaveCount(6);
    const art = page.locator('figure').first();
    await expect(art.locator('img').first()).toHaveCSS('filter', 'none');
    await expect(art.locator('.ink')).toHaveCSS('filter', 'invert(1)');
    await page.locator('a[href="#shapes"]').first().click();
    await expect(page.locator('#shapes')).toBeInViewport();
    await page.locator('.akar nav').getByText('Animals and objects').click();
    await expect(page.locator('#figures')).toBeInViewport();
    await page.locator('#spotted-cat').click();
    const detail = page.getByRole('dialog', { name: 'Spotted cat' });
    await expect(detail).toBeVisible();
    await expect(detail.getByText('Download SVG')).toHaveAttribute(
      'download',
      'akar-spotted-cat.svg'
    );
    await expect(detail.getByText('Drawing shared under CC BY-SA 4.0')).toBeVisible();
    await expect(detail.locator('p').getByText('CC BY-SA 4.0')).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/4.0/'
    );
    await detail.getByText('Close').click();
    await expect(detail).not.toBeVisible();
    expect([...assets].some((s) => s.endsWith('.zip') || s.startsWith('/akar/prints/'))).toBe(
      false
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375
    );
  });
});

test('a cold visit defers the majority of the gallery', async ({ page }) => {
  const assets = new Set<string>();
  page.on('request', (request) => assets.add(new URL(request.url()).pathname));
  await page.goto('/blog/akar');
  await page.evaluate(() => document.fonts.ready);
  expect([...assets].some((path) => /\.zip$/i.test(path))).toBe(false);
  expect([...assets].filter((s) => s.startsWith('/akar/ink/')).length).toBeLessThan(58);
  await expect(page.locator('.akar-grid > button img[loading="lazy"]')).toHaveCount(116);
});
