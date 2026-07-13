import { test, expect } from '@playwright/test';

test.describe('Landing page', () => {
  test('renders hero and primary CTAs', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Watch Twitch');
    await expect(page.getByRole('link', { name: /create party/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /explore parties/i })).toBeVisible();
  });

  test('FAQ accordion expands', async ({ page }) => {
    await page.goto('/#faq');
    const question = page.getByRole('button', { name: /how does the sync actually work/i });
    await question.click();
    await expect(page.getByText(/host is authoritative/i)).toBeVisible();
  });

  test('navigates to login and shows OAuth providers', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('link', { name: /continue with twitch/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /continue with discord/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /continue with google/i })).toBeVisible();
  });
});
