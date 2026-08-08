import { test, expect } from '@playwright/test';

const FIXTURE = '/tests/fixtures/test.html';

test.describe('CookieConsent — banner', () => {

  test('shows the banner dialog when no consent cookie exists', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    const dialog = page.locator('#cc-banner');
    await expect(dialog).toBeVisible();
  });

  test('"Accept All" sets consent and hides banner', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    await page.click('[data-cc-action="accept"]');

    // Banner should close
    await expect(page.locator('#cc-banner')).not.toBeVisible();

    // Consent cookie should be set
    const consent = await page.evaluate(() => {
      const cc = (window as any).CC;
      return cc.getConsent();
    });
    expect(consent).toEqual({
      necessary: true,
      analytics: true,
      marketing: true,
    });
  });

  test('"Reject All" keeps only required categories', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    await page.click('[data-cc-action="reject"]');

    await expect(page.locator('#cc-banner')).not.toBeVisible();

    const consent = await page.evaluate(() => {
      return (window as any).CC.getConsent();
    });
    expect(consent).toEqual({
      necessary: true,
      analytics: false,
      marketing: false,
    });
  });

});

test.describe('CookieConsent — preferences', () => {

  test('"Customize" opens the preferences dialog', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    await page.click('[data-cc-action="customize"]');

    // Banner should close, preferences should open
    await expect(page.locator('#cc-banner')).not.toBeVisible();
    await expect(page.locator('#cc-preferences')).toBeVisible();
  });

  test('"Save Preferences" persists custom choices', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Open preferences
    await page.click('[data-cc-action="customize"]');
    await expect(page.locator('#cc-preferences')).toBeVisible();

    // Toggle analytics off, marketing on
    const analyticsCb = page.locator('input[data-cc-category="analytics"]');
    const marketingCb = page.locator('input[data-cc-category="marketing"]');
    await analyticsCb.uncheck();
    await marketingCb.check();

    await page.click('[data-cc-action="save"]');

    await expect(page.locator('#cc-preferences')).not.toBeVisible();

    const consent = await page.evaluate(() => {
      return (window as any).CC.getConsent();
    });
    expect(consent).toEqual({
      necessary: true,
      analytics: false,
      marketing: true,
    });
  });

});

test.describe('CookieConsent — hasConsent / reset', () => {

  test('hasConsent reflects current state', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Accept all
    await page.click('[data-cc-action="accept"]');

    const checks = await page.evaluate(() => {
      const cc = (window as any).CC;
      return {
        analytics: cc.hasConsent('analytics'),
        marketing: cc.hasConsent('marketing'),
        necessary: cc.hasConsent('necessary'),
      };
    });
    expect(checks).toEqual({ analytics: true, marketing: true, necessary: true });
  });

  test('reset clears consent and re-shows banner', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Accept, then reset
    await page.click('[data-cc-action="accept"]');
    await page.evaluate(() => (window as any).CC.reset());

    // Banner should be visible again
    await expect(page.locator('#cc-banner')).toBeVisible();

    // Consent should be null
    const consent = await page.evaluate(() => (window as any).CC.getConsent());
    expect(consent).toBeNull();
  });

});

test.describe('CookieConsent — script activation', () => {

  test('DataAttrScriptActivator enables remote scripts on accept', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Remote script should NOT be loaded yet
    const before = await page.evaluate(() => (window as any).__remoteScriptLoaded);
    expect(before).toBeUndefined();

    await page.click('[data-cc-action="accept"]');

    // Remote script loads asynchronously after src is set
    await page.waitForFunction(() => (window as any).__remoteScriptLoaded === true);
  });

  test('DataAttrScriptActivator enables inline scripts on accept', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Inline script should NOT have run yet
    let loaded = await page.evaluate(() => (window as any).__marketingLoaded);
    expect(loaded).toBeUndefined();

    await page.click('[data-cc-action="accept"]');

    // Inline script should now have run
    loaded = await page.evaluate(() => (window as any).__marketingLoaded);
    expect(loaded).toBe(true);
  });

  test('scripts are NOT enabled for rejected categories', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Reject all — analytics and marketing should stay disabled
    await page.click('[data-cc-action="reject"]');

    const analyticsLoaded = await page.evaluate(() => (window as any).__remoteScriptLoaded);
    const marketingLoaded = await page.evaluate(() => (window as any).__marketingLoaded);
    expect(analyticsLoaded).toBeUndefined();
    expect(marketingLoaded).toBeUndefined();
  });

});

test.describe('CookieConsent — persistence', () => {

  test('consent survives page reload', async ({ page }) => {
    await page.goto(FIXTURE);
    await page.waitForFunction(() => (window as any).CC != null);

    // Accept all
    await page.click('[data-cc-action="accept"]');

    // Reload
    await page.reload();
    await page.waitForFunction(() => (window as any).CC != null);

    // Consent should be restored, banner should NOT show
    await expect(page.locator('#cc-banner')).not.toBeVisible();

    const consent = await page.evaluate(() => (window as any).CC.getConsent());
    expect(consent).toEqual({
      necessary: true,
      analytics: true,
      marketing: true,
    });
  });

});
