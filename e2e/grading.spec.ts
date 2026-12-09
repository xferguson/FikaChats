import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

const playRound = async (page: Page, order: string) => {
  await say(page, 'Hej');
  await say(page, order);
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
};

// twists=off takes the plain path (no clarifying question, no out-of-stock twist).
// Gender errors name the article (see src/grading/agreement.ts), so the wrong article is "ett".
test('a gender error shows "gender: ett" and 2 stars; the corrected retry gets 3; both persist', async ({
  page,
}) => {
  await page.goto('./?twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playRound(page, 'Jag vill ha ett kanelbulle');

  await expect(page.getByRole('list', { name: 'Fel' })).toContainText('gender: ett');
  await expect(page.getByRole('img', { name: '2 av 3 stjärnor' })).toBeVisible();

  await page.getByRole('button', { name: 'Försök igen' }).click();
  await playRound(page, 'Jag vill ha en kanelbulle');
  await expect(page.getByText('Inga fel!')).toBeVisible();
  await expect(page.getByRole('img', { name: '3 av 3 stjärnor' })).toBeVisible();

  await page.reload();
  await expect(page.getByText('Spelade rundor: 2')).toBeVisible();
});
