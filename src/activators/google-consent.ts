import type { GoogleConsentMapping, IScriptActivator } from '../types.js';
import { DEFAULT_GOOGLE_MAPPING } from '../defaults.js';

/**
 * Activates Google Consent Mode v2 by calling `gtag('consent', ...)`.
 *
 * **Two-phase flow:**
 *
 * 1. Call {@link GoogleConsentModeActivator.setDefaults} **before** the
 *    Google tag loads (in a blocking `<script>` in `<head>`).  This tells
 *    Google that everything is denied by default.
 *
 * 2. Pass an instance as {@link CookieConsentConfig.scriptActivator}.  When
 *    the user makes choices the manager calls
 *    {@link GoogleConsentModeActivator.enableScripts | enableScripts},
 *    which sends `gtag('consent', 'update', ...)`.
 *
 * **Category mapping** — each of your category keys maps to one or more
 * Google consent types.  The defaults follow a common convention:
 *
 * | Category      | Google consent types                          |
 * |---------------|-----------------------------------------------|
 * | `necessary`   | `functionality_storage`, `security_storage`   |
 * | `analytics`   | `analytics_storage`                           |
 * | `marketing`   | `ad_storage`, `ad_user_data`, `ad_personalization` |
 *
 * Pass a custom {@link GoogleConsentMapping} to override.
 *
 * @example
 * ```html
 * <!-- In <head>, BEFORE the gtag script -->
 * <script>
 *   GoogleConsentModeActivator.setDefaults();
 * </script>
 * <!-- Google tag -->
 * <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXX"></script>
 * ```
 */
export class GoogleConsentModeActivator implements IScriptActivator {
  private mapping: GoogleConsentMapping;

  constructor(mapping?: GoogleConsentMapping) {
    this.mapping = mapping ?? DEFAULT_GOOGLE_MAPPING;
  }

  /**
   * Set default (all-denied) consent state for all mapped Google consent
   * types.  Call this **before** the Google tag loads.
   */
  static setDefaults(mapping?: GoogleConsentMapping): void {
    const map = mapping ?? DEFAULT_GOOGLE_MAPPING;

    const types = new Set<string>();
    for (const typesArr of Object.values(map)) {
      for (const t of typesArr) types.add(t);
    }

    const defaults: Record<string, string> = {};
    for (const t of types) defaults[t] = 'denied';

    try {
      (window as any).gtag?.('consent', 'default', defaults);
    } catch {
      /* gtag not available — defaults will be picked up on load */
    }
  }

  /** @inheritdoc */
  enableScripts(consent: Record<string, boolean>): void {
    const update: Record<string, string> = {};

    for (const [categoryKey, googleTypes] of Object.entries(this.mapping)) {
      const value = consent[categoryKey] ? 'granted' : 'denied';
      for (const t of googleTypes) {
        update[t] = value;
      }
    }

    try {
      (window as any).gtag?.('consent', 'update', update);
    } catch {
      /* gtag not available */
    }
  }
}
