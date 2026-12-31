import type { Page } from '@playwright/test';

import { expect } from '../support/test';

// Helpers for the c-people specs: unique per run (LESSONS rule 23), screenshots at both sizes.
export const RUN = Date.now().toString(36);

/** Saves `<name>-1440.png` and `<name>-390.png` under test-results/c-people/. */
export async function shoot(page: Page, name: string): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Panels load on reads of their own: shoot once the network is quiet, not mid-spinner.
  await page.waitForLoadState('networkidle');
  await page.screenshot({
    path: `test-results/c-people/${name}-1440.png`,
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForLoadState('networkidle');
  await page.screenshot({
    path: `test-results/c-people/${name}-390.png`,
    fullPage: true,
    animations: 'disabled',
  });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, `${name} scrolls sideways at 390`).toBeLessThanOrEqual(0);
  await page.setViewportSize({ width: 1440, height: 900 });
}

/** The figure before a word in the heading's facts line ("88 contacts" -> 88). */
export async function factCount(page: Page, word: string): Promise<number> {
  const facts = page.locator('.l-heading-facts');
  await expect(facts).toContainText(word);
  const match = new RegExp(`([\\d,]+) ${word}`).exec((await facts.textContent()) ?? '');
  return Number(match?.[1]?.replaceAll(',', '') ?? NaN);
}

/** The count of a saved-view tab ("Mine 33" -> 33). */
export async function tabCount(page: Page, name: string): Promise<number> {
  const tab = page.getByRole('tab', { name: new RegExp(`^${name}`) });
  await expect(tab.locator('.l-n')).toHaveText(/\d/);
  return Number(((await tab.locator('.l-n').textContent()) ?? '').replaceAll(',', ''));
}

/** Fills a dialog field by its label (labels may end in "Optional"). */
export async function fill(page: Page, label: string, value: string): Promise<void> {
  await page
    .getByRole('dialog')
    .getByLabel(new RegExp(`^${label}`))
    .fill(value);
}
