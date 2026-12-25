import { expect, test } from '@playwright/test';
import { softwareCards } from '../../src/lib/projects';

/** Every project on `/software`; the expo owes each one a pavilion. */
const projects = Object.keys(softwareCards).sort();

// The flat page is what most browsers get, so it has to stand on its own.
test.describe('the flat page', () => {
  test('links one pavilion to every project on /software', async ({ page }) => {
    await page.goto('/expo?flat');
    await expect(page.locator('.gate-title')).toHaveText('Expo 149');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    const links = await page
      .locator('.pavilion')
      .evaluateAll((pavilions) =>
        pavilions.map((pavilion) => [
          (pavilion as HTMLElement).dataset.pavilion,
          ...[...pavilion.querySelectorAll('.pav-link')].map((link) => link.getAttribute('href')),
        ])
      );
    expect(links.sort()).toEqual(projects.map((id) => [id, `/work/${id}`]));

    await expect(page.locator('.pavilion[style*="undefined"]')).toHaveCount(0);
    for (const id of projects) {
      const plinth = page.locator(`[data-pavilion="${id}"] .plinth`);
      await expect(plinth).toHaveCount(1);
      await expect(plinth.locator('[data-exhibit]')).toHaveCount(1);

      const control = plinth
        .locator(`[data-exhibit="${id}"]`)
        .locator('button, input, textarea')
        .first();
      await expect(control, `the ${id} exhibit has something to use`).toBeVisible();
      await expect(control).toBeEnabled();
    }
  });

  test('shows how the Cord USB link changes the route', async ({ page }) => {
    await page.goto('/expo?flat');
    const cable = page.getByRole('checkbox', { name: 'Connect the USB cable' });
    const status = page.locator('.ex-cord .ex-foot');
    await expect(status).toHaveText(/offline/, { useInnerText: true });
    await cable.check();
    await expect(status).toHaveText(/mobile data/, { useInnerText: true });
    await cable.uncheck();
    await expect(status).toHaveText(/offline/, { useInnerText: true });
  });

  test('redacts what you type into Strid', async ({ page }) => {
    await page.goto('/expo?flat');
    const input = page.locator('[data-strid-in]');
    await input.fill('PAN ABCDE1234F belongs to nobody.');
    await expect(page.locator('[data-strid-out]')).not.toContainText('ABCDE1234F');
    await expect(page.locator('[data-strid-counts]')).toContainText('PAN × 1');

    await page.locator('[data-strid-style="label"]').click();
    await expect(page.locator('[data-strid-out] mark')).toHaveText('PAN');
  });

  test('keeps the Stone note across a reload, in this browser only', async ({ page }) => {
    await page.goto('/expo?flat');
    await page.locator('[data-note]').fill('# Still here\n\nA **real** note');
    await expect(page.locator('[data-note-preview] h4')).toHaveText('Still here');
    await expect(page.locator('[data-note-words]')).toHaveText('6 words');

    await page.reload();
    await expect(page.locator('[data-note]')).toHaveValue('# Still here\n\nA **real** note');
  });

  test('computes daylight that changes with the season', async ({ page }) => {
    await page.goto('/expo?flat');
    const altitude = page.locator('[data-plan-alt]');
    const march = await altitude.textContent();
    await page.locator('[data-season="-23.44"]').click();
    await expect(altitude).not.toHaveText(march!);

    // December noon over Bengaluru: the sun is high, but well short of overhead.
    await page.locator('[data-plan-range]').fill('12');
    await expect(altitude).toHaveText(/^[3-9]\d\.\d°$/);
  });

  test('runs the other exhibits', async ({ page }) => {
    await page.goto('/expo?flat');

    await page.locator('[data-tab-search]').fill('mail');
    await expect(page.locator('[data-tab-grid] li:visible')).toHaveCount(1);

    await page.locator('[data-turn-preset="82,0"]').click();
    await expect(page.locator('[data-turn-orbit-out]')).toHaveText('82°');

    await page.locator('[data-fit-a-range]').fill('60');
    await expect(page.locator('[data-fit-diff]')).toHaveText('Exactly the same height');

    await page.locator('[data-kaze-in]').fill('euler spiral');
    await expect(page.locator('[data-kaze-out] li').first()).toContainText('mode/curve.ts');

    await page.locator('[data-bird-topic="AI"]').click();
    await expect(page.locator('[data-bird-count]')).toHaveText('2');

    const before = await page.locator('[data-paper-cash]').textContent();
    await page.locator('[data-paper-ticker="RULE"]').click();
    await page.locator('[data-paper-buy]').click();
    await expect(page.locator('[data-paper-cash]')).not.toHaveText(before!);

    await page.locator('[data-term-in]').fill('whoami');
    await page.locator('[data-term-in]').press('Enter');
    await expect(page.locator('[data-term-out]')).toContainText('peritissimus');

    await page.locator('[data-watch-thesis="orbit"]').click();
    await expect(page.locator('[data-watch-face] .w-planet')).toHaveCount(3);
  });

  test('explains itself in a browser without the API', async ({ page }) => {
    await page.goto('/expo');
    const hasApi = await page.evaluate(() => 'requestPaint' in HTMLCanvasElement.prototype);
    test.skip(hasApi, 'This browser has HTML-in-Canvas.');
    await expect(page.locator('[data-expo-unsupported]')).toBeVisible();
    await expect(page.locator('[data-expo-toggle]')).toBeHidden();
    await expect(page.locator('body')).not.toHaveClass(/is-expo/);
  });
});
