import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

// The barista picks one of several "anything else?" variants at random, so accept any of the
// (non-uncertain) lines from content rather than retyping Swedish here.
const LINES_DIR = 'content/lines/cafe';
const anythingElseLines: readonly string[] = readdirSync(LINES_DIR)
  .map((f) => JSON.parse(readFileSync(`${LINES_DIR}/${f}`, 'utf8')) as Record<string, string>)
  .filter((l) => l['beat'] === 'anything-else' && l['confidence'] !== 'uncertain')
  .map((l) => l['sv'] ?? '');
const anythingElse = new RegExp(
  anythingElseLines.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
);

const say = async (page: Page, text: string) => {
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
};

test('the barista asks "anything else?", the learner orders again, then pays', async ({ page }) => {
  await page.goto('./?twists=anything-else');
  await page.getByRole('button', { name: 'Start' }).first().click();

  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  const conversation = page.getByRole('list', { name: 'Samtal' });
  await expect(conversation).toContainText(anythingElse);

  await say(page, 'Ja tack');
  await say(page, 'Jag vill ha en kaka');
  await say(page, 'Jag betalar med kort');

  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});

test('a misunderstood answer to the clarifying question is asked again', async ({ page }) => {
  await page.goto('./?twists=anything-else');
  await page.getByRole('button', { name: 'Start' }).first().click();
  await say(page, 'Hej');
  await say(page, 'Jag vill ha en kanelbulle');
  await say(page, 'qwxzy');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeHidden();
  await say(page, 'Nej tack');
  await say(page, 'Jag betalar med kort');
  await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
});
