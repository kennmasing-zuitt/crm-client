import { expect, test } from '@playwright/test';

// kit.html draws every kit component with fixture data. At 1440 and on a 390 px phone nothing may
// push the page sideways (wide tables scroll inside their own frame), so a component that stops
// wrapping or shrinking fails here. Saves kit-1440.png and kit-390.png.
for (const [width, height] of [
  [1440, 900],
  [390, 844],
] as const) {
  test(`kit.html fits ${width} px without sideways scroll`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto('/kit.html');
    await expect(page.getByRole('heading', { level: 1, name: 'UI kit' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, `kit.html at ${width} px`).toBeLessThanOrEqual(0);
    await page.screenshot({
      path: testInfo.outputPath(`kit-${width}.png`),
      fullPage: true,
      animations: 'disabled',
    });
  });
}
