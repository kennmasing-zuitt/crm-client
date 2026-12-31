import { expect, test } from '@playwright/test';

// Vite alone, no API behind /graphql and nothing mocked: the session read fails, the guard treats
// the visitor as signed out, and the sign-in page must still render in full.
test('the sign-in page renders without a server', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page).toHaveTitle('Sign in · CRM');
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
  await expect(page.locator('.l-auth-product')).toHaveText('CRM');
  await expect(page.getByLabel('Email')).toBeVisible();
  await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
  const submit = page.getByRole('button', { name: 'Continue' });
  await expect(submit).toBeDisabled();
  await page.getByLabel('Email').fill('sales-rep@crm.local');
  await page.getByLabel('Password', { exact: true }).fill('not-a-real-password');
  await expect(submit).toBeEnabled();
  // Let the disabled-to-enabled CSS transition finish before the visual evidence is captured.
  await submit.evaluate(async (button) => {
    await Promise.all(button.getAnimations().map((animation) => animation.finished));
  });
  await page.screenshot({ path: testInfo.outputPath('sign-in.png'), fullPage: true });
  // On a 390 px phone the panel narrows to the screen: nothing scrolls sideways.
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow, 'sign-in panel fits a 390 px phone').toBeLessThanOrEqual(0);
  await page.screenshot({ path: testInfo.outputPath('sign-in-390.png'), fullPage: true });
});
