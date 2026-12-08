import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

// Seed E45 (found by searching seeds against the engine): the first item ordered is sold out and
// the second order is followed by the "anything else?" clarifying question.
test('full information-gap round: price question, sold out, order for two, clarify, pay, results', async ({
  page,
}) => {
  await page.goto('./?seed=E45');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Uppdrag')).toBeVisible();
  const conversation = page.getByRole('list', { name: 'Samtal' });

  await say(page, 'Hej');

  // Ask a price: answered from the menu, and the round stays at the order beat.
  await say(page, 'Vad kostar en kanelbulle?');
  await expect(conversation).toContainText(/\d+ kr|kostar/);

  // The ordered item is sold out; the barista says so using the definite plural.
  await say(page, 'Jag vill ha en kanelbulle');
  await expect(conversation).toContainText(/Tyvärr, kanelbullarna är slut/);
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeHidden();

  // Order again, for two; the barista asks a clarifying question.
  await say(page, 'Jag vill ha två kakor');
  await expect(conversation).toContainText(/[Nn]ågot mer|[Vv]ill du ha|[Bb]ehöver du|[Vv]ar det/);
  await say(page, 'Nej tack');

  await say(page, 'Jag betalar med kort');

  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
  await expect(page.getByText('Uppdraget är klart.')).toBeVisible();
  await expect(page.getByRole('img', { name: /av 3 stjärnor/ })).toBeVisible();
});
