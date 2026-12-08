import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

// Seed AAAA makes the barista ask "anything else?" after the first order.
test('the barista asks "anything else?", the learner orders again, then pays', async ({ page }) => {
  await page.goto('./?seed=AAAA');
  await page.getByRole('button', { name: 'Start' }).click();

  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  const conversation = page.getByRole('list', { name: 'Samtal' });
  await expect(conversation).toContainText(/[Nn]ågot mer\?/);

  await say(page, 'Ja tack');
  await say(page, 'Jag vill ha en kaka');
  await say(page, 'Jag betalar med kort');

  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});

test('a misunderstood answer to the clarifying question is asked again', async ({ page }) => {
  await page.goto('./?seed=AAAA');
  await page.getByRole('button', { name: 'Start' }).click();
  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'qwxzy');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeHidden();
  await say(page, 'Nej tack');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});
