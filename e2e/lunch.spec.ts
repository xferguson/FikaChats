import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

const startLunch = async (page: Page, query: string) => {
  await page.goto(`./?${query}`);
  await page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Lunchrestaurang' }) })
    .getByRole('button', { name: 'Start' })
    .click();
};

test('lunch: a full round with three stars', async ({ page }) => {
  await startLunch(page, 'seed=PJ&twists=off');
  await say(page, 'Hej');
  await say(page, 'Vad kostar rätten?');
  const conversation = page.getByRole('list', { name: 'Samtal' });
  await expect(conversation).toContainText(/Rätten (kostar|är) \d+ (kronor|kr)/);
  await say(page, 'Jag vill ha en vegetarisk rätt och en kaffe');
  await expect(conversation).not.toContainText('Förlåt');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 av 3 stjärnor' })).toBeVisible();
});

test('lunch: a forced sold-out twist lets the learner order again', async ({ page }) => {
  await startLunch(page, 'twists=out-of-stock');
  await say(page, 'Hej');
  await say(page, 'Jag vill ha en rätt');
  const conversation = page.getByRole('list', { name: 'Samtal' });
  await expect(conversation).toContainText(/slut/);
  await say(page, 'Jag vill ha en sallad');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});
