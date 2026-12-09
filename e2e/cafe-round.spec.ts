import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

test('play a full café round, then the result persists across reload', async ({ page }) => {
  await page.goto('./?twists=off');
  await expect(page.getByText('Spelade rundor: 0')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).first().click();

  await page.getByRole('button', { name: 'Meny' }).click();
  await expect(page.getByRole('list', { name: 'Meny' })).toContainText('kr');

  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'Jag betalar med kort');

  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();

  await page.reload();
  await expect(page.getByText('Spelade rundor: 1')).toBeVisible();
});

test('gibberish gets a clarification and the round continues', async ({ page }) => {
  await page.goto('./?twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await say(page, 'Hej');
  await say(page, 'qwxzy');
  await expect(page.getByText('qwxzy')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeHidden();
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});

test('three gibberish inputs escalate: Förlåt?, rephrase, English nudge', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await say(page, 'Hej');
  const barista = page.locator('[data-speaker="barista"]');
  const before = await barista.count();
  for (let i = 1; i <= 3; i += 1) {
    await say(page, 'qwxzy');
    await expect(barista).toHaveCount(before + i);
  }
  const [first, second, third] = (await barista.allTextContents()).slice(-3);
  expect(first).not.toBe(second);
  expect(third).toMatch(/^Tell the barista/);
  await expect(page.locator('[lang="en"]', { hasText: 'Tell the barista' })).toBeVisible();
});
