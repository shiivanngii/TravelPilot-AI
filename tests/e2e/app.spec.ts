import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

function readAppKeyFromEnv(): string {
  const envPath = path.resolve(process.cwd(), '.env');
  const content = fs.readFileSync(envPath, 'utf8');
  const match = content.match(/^APP_API_KEY=(.+)$/m);
  return match ? match[1].trim() : '';
}

test('authenticates, inspects MCP Developer Dashboard, and navigates pages', async ({ page }) => {
  const appKey = readAppKeyFromEnv();
  expect(appKey.length).toBeGreaterThan(10);

  await page.goto('/');
  await expect(page.getByText('Local Workspace Sign In')).toBeVisible();

  await page.getByPlaceholder('Paste APP_API_KEY...').fill(appKey);
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page.getByText('Welcome to TravelPilot AI')).toBeVisible();

  await page.getByRole('button', { name: 'MCP Developer' }).click();
  await expect(page.getByText('MCP Developer Dashboard')).toBeVisible();
  await expect(page.getByText('search_destination').first()).toBeVisible();

  await page.getByRole('button', { name: 'About Project' }).click();
  await expect(page.getByText('About TravelPilot AI')).toBeVisible();
});
