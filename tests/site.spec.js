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
