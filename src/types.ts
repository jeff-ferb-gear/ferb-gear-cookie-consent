// ── Category ────────────────────────────────────────────────────────────────

/** Consent category configuration. */
export interface Category {
  /** Unique key (e.g. "analytics", "marketing"). */
  key: string;
  /** Human-readable label used by {@link InjectedCookieConsentUI}. */
  label?: string;
  /** Description used by {@link InjectedCookieConsentUI}. */
  description?: string;
  /** Is this category required (can't be opted out)? */
  required?: boolean;
  /** Default consent state if user hasn't chosen yet. */
  default?: boolean;
}

// ── UI ──────────────────────────────────────────────────────────────────────

/**
 * Contract that any cookie-consent UI must satisfy.
 *
 * Implement this interface to provide your own UI (React component, custom
 * HTML, etc.) and pass it as {@link CookieConsentConfig.ui}.
 */
export interface ICookieConsentUI {
  /** Wire up the UI — called once by the manager. */
  init(): void;
  /** Show the consent banner. */
  showBanner(): void;
  /** Hide the consent banner. */
  hideBanner(): void;
  /** Open the preferences / customize panel. */
  openPreferences(): void;
  /** Close the preferences / customize panel. */
  hidePreferences(): void;
  /** Read current checkbox / toggle values from the preferences panel. */
  readPreferences(): Record<string, boolean>;
}

/** Callbacks the UI fires when the user takes action. */
export interface CookieConsentUIActions {
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onSave: (consent: Record<string, boolean>) => void;
}

/** Configuration for {@link DialogCookieConsentUI}. */
export interface CookieConsentUIConfig {
  /**
   * ID of the `<dialog>` element that acts as the consent banner.
   * @default "cc-banner"
   */
  bannerId?: string;
  /**
   * ID of the `<dialog>` element that acts as the preferences panel.
   * @default "cc-preferences"
   */
  preferencesId?: string;
}

/**
 * Configuration for {@link InjectedCookieConsentUI}.
 *
 * Extends {@link CookieConsentUIConfig} with text labels so the UI can
 * generate all markup and styling itself — zero HTML required on the page.
 */
export interface InjectedCookieConsentUIConfig extends CookieConsentUIConfig {
  /** Banner heading. @default "This website uses cookies" */
  bannerTitle?: string;
  /** Banner description. @default "We use cookies to improve your experience." */
  bannerDescription?: string;
  /** Accept-all button. @default "Accept All" */
  acceptAllLabel?: string;
  /** Reject-all button. @default "Reject All" */
  rejectAllLabel?: string;
  /** Customize button. @default "Customize" */
  customizeLabel?: string;
  /** Save preferences button. @default "Save Preferences" */
  saveLabel?: string;
  /** Suffix for required checkboxes. @default "(required)" */
  requiredLabel?: string;
}

// ── Script activator ────────────────────────────────────────────────────────

/**
 * Contract for activating disabled scripts once consent is granted.
 *
 * Implement this interface to provide a custom activation strategy (e.g.
 * loading tags via a tag manager, posting messages, etc.) and pass it as
 * {@link CookieConsentConfig.scriptActivator}.
 */
export interface IScriptActivator {
  /** Activate scripts that match the given consent map. */
  enableScripts(consent: Record<string, boolean>): void;
}

/**
 * Maps category keys to Google Consent Mode v2 consent types.
 *
 * @see https://developers.google.com/tag-platform/security/concepts/consent-mode
 */
export interface GoogleConsentMapping {
  [categoryKey: string]: string[];
}

// ── Manager config ──────────────────────────────────────────────────────────

export interface CookieConsentConfig {
  /** Name of the cookie used to persist consent. */
  cookieName?: string;
  /** Days until the consent cookie expires. */
  cookieExpiryDays?: number;
  /** The consent categories to present to the user. */
  categories?: Category[];
  /**
   * Custom UI implementation.  When omitted the built-in
   * {@link CookieConsentUI} is used with {@link bannerId} /
   * {@link preferencesId}.
   */
  ui?: ICookieConsentUI;
  /**
   * ID of the `<dialog>` element that acts as the consent banner.
   * Only used when {@link ui} is not provided.
   * @default "cc-banner"
   */
  bannerId?: string;
  /**
   * ID of the `<dialog>` element that acts as the preferences panel.
   * Only used when {@link ui} is not provided.
   * @default "cc-preferences"
   */
  preferencesId?: string;
  /**
   * Custom script activator.  When omitted the built-in
   * {@link DataAttrScriptActivator} is used, which activates
   * `<script>` tags annotated with `data-cc-category` /
   * `data-cc-src` and `type="text/not-javascript"`.
   */
  scriptActivator?: IScriptActivator;
}
