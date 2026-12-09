import { expect, test, type Page } from '@playwright/test';

// Visual baselines for the themed screens (phone viewport). Tolerant of small font/AA drift.
// The end/results screen is intentionally not baselined here: it is being reworked by other tasks.
// Regenerate with: npx playwright test e2e/visual.spec.ts --update-snapshots
const shot = { maxDiffPixelRatio: 0.06, animations: 'disabled' as const };

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

// Hide the build label, which changes per commit.
const hideBuild = (page: Page) => page.addStyleTag({ content: '.footer { visibility: hidden; }' });

test('visual: start and chat screens', async ({ page }, info) => {
  test.skip(info.project.name !== 'pixel', 'one phone viewport is enough for baselines');
  // Fixed entropy so the round seed (and therefore menu and brief) is deterministic.
  await page.addInitScript(() => {
    Math.random = () => 0.25;
  });
  await page.goto('./');
  await hideBuild(page);
  await expect(page).toHaveScreenshot('start.png', shot);

  await page.getByRole('button', { name: 'Start' }).first().click();
  await page.getByRole('button', { name: 'Meny' }).click();
  await say(page, 'Hej');
  await expect(page.getByLabel('Samtal')).toContainText('Hej');
  await expect(page).toHaveScreenshot('chat.png', shot);
});
