import type { Category, CookieConsentUIActions, CookieConsentUIConfig, ICookieConsentUI, InjectedCookieConsentUIConfig } from './types.js';
import { UI_DEFAULTS } from './defaults.js';

const INJECTED_TEXTS: Required<Omit<InjectedCookieConsentUIConfig, keyof CookieConsentUIConfig>> = {
  bannerTitle: 'This website uses cookies',
  bannerDescription: 'We use cookies to improve your experience. Choose which categories you allow.',
  acceptAllLabel: 'Accept All',
  rejectAllLabel: 'Reject All',
  customizeLabel: 'Customize',
  saveLabel: 'Save Preferences',
  requiredLabel: '(required)',
};

/** Minimal inline styles scoped under `[data-cc-injected]`. */
const STYLES = `
[data-cc-injected] dialog {
  border: 1px solid #ccc; border-radius: 8px; padding: 24px;
  max-width: 480px; font-family: system-ui, sans-serif; font-size: 14px;
  color: #333; background: #fff; box-shadow: 0 4px 16px rgba(0,0,0,.12);
}
[data-cc-injected] dialog::backdrop { background: rgba(0,0,0,.4); }
[data-cc-injected] .cc-title { font-size: 18px; font-weight: 600; margin: 0 0 8px; }
[data-cc-injected] .cc-desc  { margin: 0 0 16px; color: #555; }
[data-cc-injected] .cc-actions { display: flex; gap: 8px; flex-wrap: wrap; }
[data-cc-injected] .cc-actions button { padding: 8px 16px; border-radius: 4px;
  border: 1px solid #ccc; cursor: pointer; font-size: 13px; background: #f5f5f5; }
[data-cc-injected] .cc-actions .cc-accept { background: #1a73e8; color: #fff; border-color: #1a73e8; }
[data-cc-injected] .cc-item { display: flex; flex-wrap: wrap; align-items: center;
  gap: 8px; padding: 8px 0; border-bottom: 1px solid #eee; }
[data-cc-injected] .cc-item small { width: 100%; color: #777; margin-left: 24px; }
`;

let styleInjected = false;

/**
 * Generates consent banner and preferences `<dialog>` elements
 * programmatically — no HTML needed on the page.  Includes minimal
 * inline styles.
 *
 * Use this for a quick drop-in solution.  For full markup control use
 * {@link DialogCookieConsentUI} instead.
 */
export class InjectedCookieConsentUI implements ICookieConsentUI {
  private bannerId: string;
  private preferencesId: string;
  private categories: Category[];
  private texts: Required<Omit<InjectedCookieConsentUIConfig, keyof CookieConsentUIConfig>>;
  private actions: CookieConsentUIActions;

  private bannerDialog: HTMLDialogElement | null = null;
  private preferencesDialog: HTMLDialogElement | null = null;

  constructor(
    config: InjectedCookieConsentUIConfig,
    categories: Category[],
    actions: CookieConsentUIActions,
  ) {
    this.bannerId = config.bannerId ?? UI_DEFAULTS.bannerId;
    this.preferencesId = config.preferencesId ?? UI_DEFAULTS.preferencesId;
    this.categories = categories;
    this.texts = { ...INJECTED_TEXTS };
    if (config.bannerTitle) this.texts.bannerTitle = config.bannerTitle;
    if (config.bannerDescription) this.texts.bannerDescription = config.bannerDescription;
    if (config.acceptAllLabel) this.texts.acceptAllLabel = config.acceptAllLabel;
    if (config.rejectAllLabel) this.texts.rejectAllLabel = config.rejectAllLabel;
    if (config.customizeLabel) this.texts.customizeLabel = config.customizeLabel;
    if (config.saveLabel) this.texts.saveLabel = config.saveLabel;
    if (config.requiredLabel) this.texts.requiredLabel = config.requiredLabel;
    this.actions = actions;
  }

  // ── ICookieConsentUI ──────────────────────────────────────────────────

  init(): void {
    if (!styleInjected) {
      const style = document.createElement('style');
      style.textContent = STYLES;
      document.head.appendChild(style);
      styleInjected = true;
    }

    this.bannerDialog = this.buildBanner();
    this.preferencesDialog = this.buildPreferences();

    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-cc-injected', '');
    wrapper.appendChild(this.bannerDialog);
    wrapper.appendChild(this.preferencesDialog);
    document.body.appendChild(wrapper);
  }

  showBanner(): void {
    this.bannerDialog?.showModal();
  }

  hideBanner(): void {
    this.bannerDialog?.close();
  }

  openPreferences(): void {
    this.preferencesDialog?.showModal();
  }

  hidePreferences(): void {
    this.preferencesDialog?.close();
  }

  readPreferences(): Record<string, boolean> {
    if (!this.preferencesDialog) return {};

    const consent: Record<string, boolean> = {};
    const checkboxes = this.preferencesDialog.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"][data-cc-category]',
    );
    checkboxes.forEach((cb) => {
      const key = cb.dataset.ccCategory;
      if (key) consent[key] = cb.checked;
    });
    return consent;
  }

  // ── Builders ──────────────────────────────────────────────────────────

  private buildBanner(): HTMLDialogElement {
    const d = document.createElement('dialog');
    d.id = this.bannerId;

    d.innerHTML = `
      <p class="cc-title">${this.esc(this.texts.bannerTitle)}</p>
      <p class="cc-desc">${this.esc(this.texts.bannerDescription)}</p>
      <div class="cc-actions">
        <button class="cc-accept" data-cc-action="accept" type="button">
          ${this.esc(this.texts.acceptAllLabel)}
        </button>
        <button data-cc-action="reject" type="button">
          ${this.esc(this.texts.rejectAllLabel)}
        </button>
        <button data-cc-action="customize" type="button">
          ${this.esc(this.texts.customizeLabel)}
        </button>
      </div>`;

    this.wire(d, 'accept', () => this.actions.onAcceptAll());
    this.wire(d, 'reject', () => this.actions.onRejectAll());
    this.wire(d, 'customize', () => {
      this.hideBanner();
      this.openPreferences();
    });
    return d;
  }

  private buildPreferences(): HTMLDialogElement {
    const d = document.createElement('dialog');
    d.id = this.preferencesId;

    let items = '';
    for (const cat of this.categories) {
      const checked = cat.default ? ' checked' : '';
      const disabled = cat.required ? ' disabled' : '';
      const reqLabel = cat.required ? ` ${this.esc(this.texts.requiredLabel)}` : '';
      items += `
        <label class="cc-item">
          <input type="checkbox" data-cc-category="${this.esc(cat.key)}"${checked}${disabled}>
          <span>${this.esc(cat.label ?? cat.key)}${reqLabel}</span>
          <small>${this.esc(cat.description ?? '')}</small>
        </label>`;
    }

    d.innerHTML = `
      <p class="cc-title">${this.esc(this.texts.customizeLabel)}</p>
      ${items}
      <div class="cc-actions" style="margin-top:16px">
        <button class="cc-accept" data-cc-action="save" type="button">
          ${this.esc(this.texts.saveLabel)}
        </button>
      </div>`;

    this.wire(d, 'save', () => {
      const consent = this.readPreferences();
      this.hidePreferences();
      this.actions.onSave(consent);
    });
    return d;
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  private wire(el: HTMLElement, action: string, handler: () => void): void {
    const btn = el.querySelector(`[data-cc-action="${action}"]`);
    if (btn) btn.addEventListener('click', handler);
  }

  private esc(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
