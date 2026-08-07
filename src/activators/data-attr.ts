import type { IScriptActivator } from '../types.js';

/**
 * Default script activator — activates `<script>` tags via `data-cc-*`
 * attributes.
 *
 * Two conventions are supported:
 *
 * 1. **Remote scripts** — a `<script>` with `data-cc-category` and
 *    `data-cc-src`; the real `src` is set from `data-cc-src` when consent
 *    is granted.
 *
 *    ```html
 *    <script data-cc-category="analytics" data-cc-src="app.js"></script>
 *    ```
 *
 * 2. **Inline scripts** — a `<script>` with `data-cc-category` and
 *    `type="text/not-javascript"`; the type is flipped to
 *    `text/javascript` and the element is cloned + replaced to force the
 *    browser to execute it.
 *
 *    ```html
 *    <script data-cc-category="analytics" type="text/not-javascript">
 *      console.log("runs only after consent");
 *    </script>
 *    ```
 */
export class DataAttrScriptActivator implements IScriptActivator {
  /** @inheritdoc */
  enableScripts(consent: Record<string, boolean>): void {
    // 1. Remote scripts: data-cc-src → src
    const remoteScripts = document.querySelectorAll<HTMLScriptElement>(
      'script[data-cc-category][data-cc-src]',
    );
    remoteScripts.forEach((el) => {
      const category = el.dataset.ccCategory;
      if (category && consent[category]) {
        el.src = el.dataset.ccSrc!;
        el.removeAttribute('data-cc-src');
      }
    });

    // 2. Inline scripts: type="text/not-javascript" → text/javascript + clone
    const inlineScripts = document.querySelectorAll<HTMLScriptElement>(
      'script[data-cc-category][type="text/not-javascript"]',
    );
    inlineScripts.forEach((el) => {
      const category = el.dataset.ccCategory;
      if (category && consent[category]) {
        el.type = 'text/javascript';
        el.replaceWith(el.cloneNode(true));
      }
    });
  }
}
