import { expect, test } from '@playwright/test';

interface ManifestIcon {
  src: string;
  sizes: string;
  purpose?: string;
}

test('manifest is installable on Android and iOS', async ({ page, request }) => {
  await page.goto('./');

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBeTruthy();
  const manifestUrl = new URL(manifestHref ?? '', page.url()).toString();
  const manifest = (await (await request.get(manifestUrl)).json()) as {
    name: string;
    short_name: string;
    display: string;
    start_url: string;
    scope: string;
    icons: ManifestIcon[];
  };

  expect(manifest.name).toBe('FikaChats');
  expect(manifest.display).toBe('standalone');
  expect(manifest.start_url).toBe('/FikaChats/');
  expect(manifest.scope).toBe('/FikaChats/');
  expect(manifest.icons.map((i) => i.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
  expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);

  for (const icon of manifest.icons) {
    const res = await request.get(new URL(icon.src, manifestUrl).toString());
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()['content-type']).toContain('image/png');
  }

  const touchIcon = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  const touchRes = await request.get(new URL(touchIcon ?? '', page.url()).toString());
  expect(touchRes.status()).toBe(200);
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  );
});

test('service worker registers and the app works offline', async ({ page, context }) => {
  await page.goto('./');
  const state = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active?.state === 'activated') return 'activated';
    await new Promise((resolve) => reg.active?.addEventListener('statechange', resolve));
    return reg.active?.state;
  });
  expect(state).toBe('activated');
  // Ensure the page is controlled before going offline.
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('FikaChats');
  await context.setOffline(false);
});
