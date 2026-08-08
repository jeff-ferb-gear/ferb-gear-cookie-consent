import type { Category, CookieConsentConfig, ICookieConsentUI, IScriptActivator } from './types.js';
import { DEFAULTS, DEFAULT_CATEGORIES } from './defaults.js';
import { getCookie, setCookie } from './cookies.js';
import { DataAttrScriptActivator } from './activators/data-attr.js';
import { DialogCookieConsentUI } from './ui.js';

/**
 * Consent manager — owns the consent cookie, category definitions, and
 * script activation.  Delegates UI to {@link DialogCookieConsentUI}.
 */
export class CookieConsentManager {
  private config: Required<Omit<CookieConsentConfig, 'categories' | 'ui' | 'scriptActivator'>> & {
    categories: Category[];
  };

  /** The UI instance this manager controls. */
  readonly ui: ICookieConsentUI;

  /** The script activator this manager uses. */
  readonly scriptActivator: IScriptActivator;

  constructor(userConfig: CookieConsentConfig = {}) {
    this.config = {
      ...DEFAULTS,
      categories: userConfig.categories ?? DEFAULT_CATEGORIES,
    };

    this.scriptActivator = userConfig.scriptActivator ?? new DataAttrScriptActivator();

    this.ui =
      userConfig.ui ??
      new DialogCookieConsentUI(
        { bannerId: this.config.bannerId, preferencesId: this.config.preferencesId },
        {
          onAcceptAll: () => this.handleAcceptAll(),
          onRejectAll: () => this.handleRejectAll(),
          onSave: (consent) => this.handleSave(consent),
        },
      );
  }

  // ── Public API ──────────────────────────────────────────────────────────

  /**
   * Initialise: wire the UI, then either show the banner or activate
   * scripts if consent already exists.
   */
  init(): void {
    this.ui.init();

    const existing = this.getConsent();
    if (existing !== null) {
      this.scriptActivator.enableScripts(existing);
    } else {
      this.ui.showBanner();
    }
  }

  /** Return the current consent state (or null if none set). */
  getConsent(): Record<string, boolean> | null {
    const raw = getCookie(this.config.cookieName);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      return null;
    }
  }

  /** Check if a given category has been consented to. */
  hasConsent(categoryKey: string): boolean {
    const consent = this.getConsent();
    if (!consent) return false;
    return consent[categoryKey] === true;
  }

  /** Programmatically set consent (does not show UI). */
  setConsent(consent: Record<string, boolean>): void {
    setCookie(this.config.cookieName, JSON.stringify(consent), this.config.cookieExpiryDays);
  }

  /** Remove consent and show the banner again. */
  reset(): void {
    setCookie(this.config.cookieName, '', -1);
    this.ui.showBanner();
  }

  // ── Event Handlers ──────────────────────────────────────────────────────

  private handleAcceptAll(): void {
    const consent: Record<string, boolean> = {};
    for (const cat of this.config.categories) {
      consent[cat.key] = true;
    }
    this.setConsent(consent);
    this.ui.hideBanner();
    this.scriptActivator.enableScripts(consent);
  }

  private handleRejectAll(): void {
    const consent: Record<string, boolean> = {};
    for (const cat of this.config.categories) {
      consent[cat.key] = cat.required ? true : false;
    }
    this.setConsent(consent);
    this.ui.hideBanner();
    this.scriptActivator.enableScripts(consent);
  }

  private handleSave(consent: Record<string, boolean>): void {
    this.setConsent(consent);
    this.scriptActivator.enableScripts(consent);
  }
}
