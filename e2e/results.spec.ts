import { expect, test, type Page } from '@playwright/test';

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

const playRound = async (page: Page) => {
  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
};

test('results show stars and seed; retry reproduces the same menu and barista lines', async ({
  page,
}) => {
  await page.goto('./?seed=PJ&twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  const firstLine1 = await page.locator('[lang="sv"]').first().innerText();
  await page.getByRole('button', { name: 'Meny' }).click();
  const menu1 = await page.getByRole('list', { name: 'Meny' }).innerText();
  await page.keyboard.press('Escape');
  await playRound(page);
  await expect(page.getByRole('img', { name: /av 3 stjärnor/ })).toBeVisible();
  const seedText = await page.getByText(/^Seed:/).innerText();

  await page.getByRole('button', { name: 'Försök igen' }).click();
  expect(await page.locator('[lang="sv"]').first().innerText()).toBe(firstLine1);
  await page.getByRole('button', { name: 'Meny' }).click();
  expect(await page.getByRole('list', { name: 'Meny' }).innerText()).toBe(menu1);
  await page.keyboard.press('Escape');
  await playRound(page);
  expect(await page.getByText(/^Seed:/).innerText()).toBe(seedText);

  await page.getByRole('button', { name: 'Ny runda' }).click();
  await expect(page.getByLabel('Ditt svar')).toBeVisible();
});

test('results screen: the model-answers button is centred like the other actions', async ({
  page,
}) => {
  await page.goto('./?seed=PJ&twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await playRound(page);
  const viewport = page.viewportSize();
  const box = await page.getByRole('button', { name: 'Visa modellsvar' }).boundingBox();
  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();
  const centre = (box?.x ?? 0) + (box?.width ?? 0) / 2;
  expect(Math.abs(centre - (viewport?.width ?? 0) / 2)).toBeLessThan(3);
});
