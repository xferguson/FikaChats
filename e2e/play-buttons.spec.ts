import { expect, test } from '@playwright/test';

test('play button speaks a barista line in sv-SE and can be switched off', async ({ page }) => {
  await page.addInitScript(() => {
    const spoken: { text: string; lang: string }[] = [];
    (window as unknown as { __spoken: typeof spoken }).__spoken = spoken;
    class FakeUtterance {
      lang = '';
      rate = 1;
      voice: unknown = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: FakeUtterance });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        cancel: () => undefined,
        getVoices: () => [],
        speak: (u: FakeUtterance) => spoken.push({ text: u.text, lang: u.lang }),
      },
    });
  });

  await page.goto('./?twists=off');
  await page.getByRole('button', { name: 'Start' }).first().click();

  const bubble = page.locator('.bubble--barista').first();
  const expected = (await bubble.locator('.bubble__text').innerText()).trim();
  await bubble.getByRole('button', { name: 'Lyssna' }).click();
  const spoken = await page.evaluate(
    () => (window as unknown as { __spoken: { text: string; lang: string }[] }).__spoken,
  );
  expect(spoken).toEqual([{ text: expected, lang: 'sv-SE' }]);
  await expect(
    page.locator('.bubble--learner').getByRole('button', { name: 'Lyssna' }),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'Inställningar' }).click();
  await page.getByRole('checkbox', { name: 'Visa uppspelningsknappar' }).uncheck();
  await page.getByRole('dialog').getByRole('button', { name: 'Stäng' }).click();
  await expect(page.getByRole('button', { name: 'Lyssna' })).toHaveCount(0);
});
