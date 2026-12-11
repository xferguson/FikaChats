import { expect, test, type Page } from '@playwright/test';

/**
 * QA sweep (T6.5): plays every registered scenario to its result screen, with twists off and with
 * each twist forced, as a learner would. Fails on console errors, page errors or an empty barista
 * turn. Set QA_SHOTS=<dir> to also save a screenshot of the conversation and result per run.
 */

interface Play {
  readonly id: string;
  readonly title: string;
  /** First order, then a replacement order used when the first item is sold out. */
  readonly order: string;
  readonly replacement: string;
}

const SCENARIOS: readonly Play[] = [
  {
    id: 'cafe',
    title: 'Kafé',
    order: 'Jag vill ha en kaffe och en kanelbulle',
    replacement: 'Jag vill ha en kaffe och en kanelbulle',
  },
  {
    id: 'bakery',
    title: 'Bageri',
    order: 'Jag vill ha tre kanelbullar och ett formbröd',
    replacement: 'Jag vill ha tre kardemummabullar och en limpa',
  },
  {
    id: 'lunch',
    title: 'Lunchrestaurang',
    order: 'Jag vill ha en vegetarisk rätt och en kaffe',
    replacement: 'Jag vill ha en sallad',
  },
];

const TWISTS = ['off', 'out-of-stock', 'size', 'milk', 'here-or-togo', 'anything-else'] as const;

/** Learner answer for a barista line, keyed by what the barista just asked. */
const ANSWERS: readonly (readonly [RegExp, string])[] = [
  [/storlek|stor eller/i, 'En stor'],
  [/mjölk/i, 'Med havremjölk'],
  [/här eller|äta här/i, 'Att ta med'],
  [/något mer|är det allt|behöver du/i, 'Nej tack'],
];

/** Every barista line seen so far (the result screen replaces the conversation). */
const seen = new WeakMap<Page, Set<string>>();

const say = async (page: Page, text: string) => {
  const barista = page.locator('[data-speaker="barista"]');
  const before = await barista.count();
  await page.getByLabel('Ditt svar').fill(text);
  await page.getByRole('button', { name: 'Skicka' }).click();
  await expect
    .poll(
      async () =>
        (await barista.count()) > before ||
        (await page.getByRole('heading', { name: 'Klart!' }).isVisible()),
    )
    .toBe(true);
  if (await page.getByRole('heading', { name: 'Klart!' }).isVisible()) return;
  const set = seen.get(page) ?? new Set<string>();
  seen.set(page, set);
  for (const line of await barista.allTextContents()) set.add(line);
};

const lastBarista = async (page: Page): Promise<string> =>
  (await page.locator('[data-speaker="barista"]').last().textContent()) ?? '';

for (const play of SCENARIOS) {
  for (const twist of TWISTS) {
    test(`qa sweep: ${play.id} with twists=${twist} reaches a result`, async ({ page }, info) => {
      const problems: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') problems.push(`console: ${m.text()}`);
      });
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));

      await page.goto(`./?twists=${twist}&seed=QA${play.id.length}`);
      await page
        .getByRole('listitem')
        .filter({ has: page.getByRole('heading', { name: play.title }) })
        .getByRole('button', { name: 'Start' })
        .click();

      await say(page, 'Hej');
      await say(page, play.order);

      // Answer whatever the barista asks next (twist question or sold-out notice), then pay.
      for (let step = 0; step < 4; step += 1) {
        if (await page.getByRole('heading', { name: 'Klart!' }).isVisible()) break;
        const line = await lastBarista(page);
        if (/slut/i.test(line)) {
          await say(page, play.replacement);
          continue;
        }
        const answer = ANSWERS.find(([re]) => re.test(line));
        if (answer === undefined) break;
        await say(page, answer[1]);
      }
      if (!(await page.getByRole('heading', { name: 'Klart!' }).isVisible())) {
        await say(page, 'Jag betalar med kort');
      }

      await expect(page.getByRole('heading', { name: 'Klart!' })).toBeVisible();
      await expect(page.getByRole('img', { name: /av 3 stjärnor/ })).toBeVisible();

      const lines = [...(seen.get(page) ?? [])];
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line.trim()).not.toBe('');
      expect(problems).toEqual([]);

      const dir = process.env['QA_SHOTS'];
      if (dir !== undefined) {
        await page.screenshot({
          path: `${dir}/${info.project.name}-${play.id}-${twist}.png`,
          fullPage: true,
        });
      }
    });
  }
}
