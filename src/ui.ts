import type { CookieConsentUIActions, CookieConsentUIConfig, ICookieConsentUI } from './types.js';
import { UI_DEFAULTS } from './defaults.js';

/**
 * Manages user-provided `<dialog>` elements — resolves them by ID,
 * wires up `data-cc-action` buttons, and fires the supplied
 * {@link CookieConsentUIActions} callbacks.
 *
 * Use this when you want full control over the dialog markup and styling.
 * For a zero-markup approach see {@link InjectedCookieConsentUI}.
 */
export class DialogCookieConsentUI implements ICookieConsentUI {
  private bannerId: string;
  private preferencesId: string;
  private actions: CookieConsentUIActions;

  private bannerDialog: HTMLDialogElement | null = null;
  private preferencesDialog: HTMLDialogElement | null = null;
  private hooked = false;

  constructor(
    config: CookieConsentUIConfig = {},
    actions: CookieConsentUIActions,
  ) {
    this.bannerId = config.bannerId ?? UI_DEFAULTS.bannerId;
    this.preferencesId = config.preferencesId ?? UI_DEFAULTS.preferencesId;
    this.actions = actions;
  }

  // ── Public API ────────────────────────────────────────────────────────

  /** Resolve dialogs and wire button handlers (idempotent). */
  init(): void {
    if (this.hooked) return;

    this.bannerDialog = this.resolveDialog(this.bannerId);
    this.preferencesDialog = this.resolveDialog(this.preferencesId);

    this.wire(this.bannerDialog, 'accept', () => this.actions.onAcceptAll());
    this.wire(this.bannerDialog, 'reject', () => this.actions.onRejectAll());
    this.wire(this.bannerDialog, 'customize', () => {
      this.hideBanner();
      this.openPreferences();
    });
    this.wire(this.preferencesDialog, 'save', () => {
      const consent = this.readPreferences();
      this.hidePreferences();
      this.actions.onSave(consent);
    });

    this.hooked = true;
  }

  /** Show the consent banner `<dialog>`. */
  showBanner(): void {
    this.bannerDialog?.showModal();
  }

  /** Close the consent banner `<dialog>`. */
  hideBanner(): void {
    this.bannerDialog?.close();
  }

  /** Open the preferences `<dialog>`. */
  openPreferences(): void {
    this.preferencesDialog?.showModal();
  }

  /** Close the preferences `<dialog>`. */
  hidePreferences(): void {
    this.preferencesDialog?.close();
  }

  /**
   * Read the current checkbox values from the preferences dialog.
   * Returns a map of category key → checked state.
   */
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

  // ── Internals ─────────────────────────────────────────────────────────

  private resolveDialog(id: string): HTMLDialogElement {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`DialogCookieConsentUI: <dialog id="${id}"> not found in the DOM.`);
    }
    if (!(el instanceof HTMLDialogElement)) {
      throw new Error(`DialogCookieConsentUI: #${id} is not a <dialog> element.`);
    }
    return el;
  }

  private wire(
    dialog: HTMLDialogElement | null,
    action: string,
    handler: () => void,
  ): void {
    if (!dialog) return;
    const btn = dialog.querySelector(`[data-cc-action="${action}"]`);
    if (btn) {
      btn.addEventListener('click', handler);
    }
  }
}
