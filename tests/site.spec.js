import { expect, test } from '@playwright/test';

const pages = ['/', '/facilitator/'];
const widths = [320, 390, 761, 1440];

for (const path of pages) {
  for (const width of widths) {
    test(`${path} headings fit a ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3')].flatMap((heading) => {
          const range = document.createRange();
          range.selectNodeContents(heading);
          const right = Math.max(...[...range.getClientRects()].map((rect) => rect.right));
          return right > document.documentElement.clientWidth ? [`${heading.textContent} ends at ${right}px`] : [];
        }),
      );
      expect(clipped).toEqual([]);
    });
  }

  test(`${path} loads its fonts from this site without policy violations`, async ({ page, baseURL }) => {
    const errors = [];
    const foreign = [];
    // Cloudflare injects this beacon at the edge and the policy blocks it; it is not part of the build.
    const edge = 'static.cloudflareinsights.com';
    page.on('console', (message) => message.type() === 'error' && !message.text().includes(edge) && errors.push(message.text()));
    page.on('request', (request) => !request.url().startsWith(baseURL) && !request.url().includes(edge) && foreign.push(request.url()));
    await page.goto(path);
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family.replaceAll('"', ''));
    });
    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
    expect(loaded).toContain('Manrope');
    expect(loaded).toContain('DM Mono');
  });
}

for (const width of widths) {
  test(`the hero graphic neither covers nor takes taps from the actions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const covered = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.hero .actions a')].flatMap((link) => {
          link.scrollIntoView({ block: 'center', behavior: 'instant' });
          const { left, right, top, bottom } = link.getBoundingClientRect();
          const corners = [[left + 1, top + 1], [right - 1, top + 1], [left + 1, bottom - 1], [right - 1, bottom - 1]];
          return corners
            .filter(([x, y]) => document.elementFromPoint(x, y)?.closest('.signal'))
            .map(([x, y]) => `${link.textContent} is under the graphic at ${x},${y}`);
        }),
      );
    expect(await covered()).toEqual([]);
    await expect(page.locator('.signal')).toHaveCSS('pointer-events', 'none');
    // With taps switched on for the graphic, elementFromPoint tells what is painted on top.
    await page.locator('.signal').evaluate((graphic) => graphic.style.setProperty('pointer-events', 'auto', 'important'));
    expect(await covered()).toEqual([]);
  });
}
