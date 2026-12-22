/**
 * In-page probes for checks that axe-core does not make.
 *
 * `installProbes` is serialised by Playwright and evaluated inside the page, so
 * it must be fully self-contained: no imports and no references to anything
 * outside its own body. It attaches `window.__apProbe`, which later
 * `page.evaluate` calls use. The probes only read the page, apart from a
 * `data-ap-k` attribute used to recognise elements across Tab presses, a
 * stylesheet that makes scrolling and transitions instant, and `hidePopup`,
 * which takes a popup that cannot be closed out of the way.
 */

export interface ProbeTarget {
  selector: string;
  html: string;
  label: string;
}

export interface FocusStop extends ProbeTarget {
  key: string | null;
  tag: string;
  /** Focus sits on an iframe or shadow host; Tab moves inside it while activeElement stays put. */
  container: boolean;
  /** Focus is inside a dialog, where cycling focus is expected while it is open. */
  inDialog: boolean;
  indicator: boolean;
  offscreen: boolean;
  obscured: 'none' | 'partial' | 'full';
  obscuredBy: string | null;
}

/** A dialog or fixed layer that is open over the page. */
export interface OpenPopup extends ProbeTarget {
  /** Visible controls inside the popup. */
  controls: number;
}

export interface KeyboardPrep {
  candidates: number;
  pseudoInteractive: ProbeTarget[];
}

export interface ReflowResult {
  overflow: boolean;
  scrollWidth: number;
  viewportWidth: number;
  offenders: ProbeTarget[];
  onlyExceptions: boolean;
}

export interface AutocompleteFinding extends ProbeTarget {
  expected: string;
  actual: string | null;
  basis: 'label' | 'name';
}

export interface FieldContrastFinding extends ProbeTarget {
  ratio: number;
  border: string;
  background: string;
}

export interface PageInventory {
  title: string;
  lang: string | null;
  videos: number;
  audios: number;
  mediaEmbeds: number;
  autoplayMedia: number;
  liveMediaHints: number;
  formControls: number;
  passwordFields: number;
  captcha: boolean;
  longAnimations: number;
  carousels: number;
  marquees: number;
  metaRefresh: boolean;
  searchForm: boolean;
  sitemapLink: boolean;
  navLinks: string[];
  helpItems: string[];
  landmarks: string[];
  headings: number;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    __apProbe?: any;
  }
}

export function installProbes(): void {
  if (window.__apProbe) return;

  const FOCUSABLE = 'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, summary, audio[controls], video[controls], [contenteditable=""], [contenteditable="true"], [tabindex]';

  function isVisible(el: Element): boolean {
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function cssEscape(value: string): string {
    return (window.CSS && CSS.escape) ? CSS.escape(value) : value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  function selectorFor(el: Element): string {
    if (el.id && document.querySelectorAll(`#${cssEscape(el.id)}`).length === 1 && !/\d{4,}/.test(el.id)) {
      return `#${cssEscape(el.id)}`;
    }
    const parts: string[] = [];
    let node: Element | null = el;
    while (node && node.nodeType === 1 && node !== document.documentElement && parts.length < 7) {
      let part = node.tagName.toLowerCase();
      if (node.id && !/\d{4,}/.test(node.id) && document.querySelectorAll(`#${cssEscape(node.id)}`).length === 1) {
        parts.unshift(`#${cssEscape(node.id)}`);
        break;
      }
      const parent: Element | null = node.parentElement;
      if (parent) {
        const sameTag = Array.from(parent.children).filter(child => child.tagName === node!.tagName);
        if (sameTag.length > 1) part += `:nth-of-type(${sameTag.indexOf(node) + 1})`;
      }
      parts.unshift(part);
      node = parent;
    }
    return parts.join(' > ');
  }

  function snippet(el: Element): string {
    const html = (el.outerHTML || '').replace(/ data-ap-k="k\d+"/g, '');
    if (html.length <= 300) return html;
    const open = html.slice(0, html.indexOf('>') + 1);
    return open.length > 0 && open.length < 300 ? `${open}…` : `${html.slice(0, 297)}…`;
  }

  function textOf(el: Element | null): string {
    if (!el) return '';
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function accessibleLabel(el: Element): string {
    const aria = el.getAttribute('aria-label');
    if (aria) return aria.trim();
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      const text = labelledBy.split(/\s+/).map(id => textOf(document.getElementById(id))).join(' ').trim();
      if (text) return text;
    }
    const labels = (el as HTMLInputElement).labels;
    if (labels && labels.length) return Array.from(labels).map(label => textOf(label)).join(' ').trim();
    const text = textOf(el);
    if (text) return text.slice(0, 80);
    return (el.getAttribute('title') || el.getAttribute('alt') || el.getAttribute('placeholder') || '').trim();
  }

  function target(el: Element) {
    return { selector: selectorFor(el), html: snippet(el), label: accessibleLabel(el).slice(0, 120) };
  }

  // ---- colour helpers ----
  type Rgba = [number, number, number, number];
  function parseColor(value: string): Rgba | null {
    const match = value.match(/rgba?\(([^)]+)\)/);
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some(n => Number.isNaN(n))) return null;
    return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
  }
  function blend(top: Rgba, bottom: Rgba): Rgba {
    const a = top[3] + bottom[3] * (1 - top[3]);
    if (a === 0) return [0, 0, 0, 0];
    const mix = (i: number) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / a;
    return [mix(0), mix(1), mix(2), a];
  }
  function luminance(c: Rgba): number {
    const channel = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
  }
  function contrast(a: Rgba, b: Rgba): number {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  /** Effective background behind an element, or null when an image or gradient makes it unknown. */
  function backgroundBehind(el: Element | null): Rgba | null {
    const layers: Rgba[] = [];
    let node: Element | null = el;
    while (node) {
      const style = getComputedStyle(node);
      if (style.backgroundImage && style.backgroundImage !== 'none') return null;
      const color = parseColor(style.backgroundColor);
      if (color && color[3] > 0) {
        layers.push(color);
        if (color[3] >= 0.99) break;
      }
      node = node.parentElement;
    }
    let result: Rgba = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) result = blend(layers[i], result);
    return result;
  }
  function hex(c: Rgba): string {
    return `#${[c[0], c[1], c[2]].map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  }

  /**
   * Jump to the end state of smooth scrolling and transitions. Otherwise a focused
   * element is measured while the page is still moving and looks off-screen.
   * A constructed stylesheet works under a Content-Security-Policy, a <style> may not.
   */
  function settleMotion() {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('*, *::before, *::after { scroll-behavior: auto !important; transition-duration: 0s !important; transition-delay: 0s !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }

  // ---- keyboard ----
  const STYLE_PROPS = ['outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'borderTopColor', 'borderBottomColor',
    'borderLeftColor', 'borderRightColor', 'borderTopWidth', 'borderBottomWidth', 'backgroundColor', 'color',
    'textDecorationLine', 'opacity', 'transform', 'filter'] as const;

  function styleSignature(el: Element): string {
    const parts: string[] = [];
    const own = getComputedStyle(el);
    for (const prop of STYLE_PROPS) parts.push(String(own[prop]));
    for (const pseudo of ['::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      parts.push(s.content, s.outlineStyle, s.boxShadow, s.backgroundColor, s.borderBottomColor, s.opacity, s.transform);
    }
    const parent = el.parentElement;
    if (parent) {
      const p = getComputedStyle(parent);
      parts.push(p.outlineStyle, p.boxShadow, p.backgroundColor, p.borderBottomColor);
    }
    // Visually hidden radios and checkboxes often show focus on their label or the styled sibling.
    const proxies: Element[] = [];
    const labels = (el as HTMLInputElement).labels;
    if (labels) proxies.push(...Array.from(labels));
    if (el.nextElementSibling) proxies.push(el.nextElementSibling);
    for (const proxy of proxies.slice(0, 3)) {
      const q = getComputedStyle(proxy);
      parts.push(q.outlineStyle, q.outlineWidth, q.boxShadow, q.backgroundColor, q.color, q.borderBottomColor);
    }
    const child = el.firstElementChild;
    if (child) {
      const c = getComputedStyle(child);
      parts.push(c.outlineStyle, c.boxShadow, c.backgroundColor, c.color, c.textDecorationLine, c.borderBottomColor);
    }
    return parts.join('|');
  }

  const baseline = new Map<string, string>();

  function prepareKeyboard() {
    // Runs again after a popup is closed, when the elements and their styles may differ.
    baseline.clear();
    for (const el of Array.from(document.querySelectorAll('[data-ap-k]'))) el.removeAttribute('data-ap-k');
    const all = Array.from(document.querySelectorAll(FOCUSABLE));
    let index = 0;
    for (const el of all) {
      const key = `k${index++}`;
      el.setAttribute('data-ap-k', key);
      if (isVisible(el)) baseline.set(key, styleSignature(el));
    }
    const pseudo: ReturnType<typeof target>[] = [];
    const interactiveRoles = ['button', 'link', 'checkbox', 'radio', 'tab', 'menuitem', 'switch', 'option', 'slider', 'combobox', 'treeitem'];
    const candidates = document.querySelectorAll('[onclick], [role]');
    for (const el of Array.from(candidates)) {
      if (el.matches(FOCUSABLE) || !isVisible(el)) continue;
      const role = el.getAttribute('role') || '';
      const hasClick = el.hasAttribute('onclick');
      if (role && !interactiveRoles.includes(role) && !hasClick) continue;
      if (!role && !hasClick) continue;
      // Ignore wrappers whose click handler only delegates to a real control inside.
      if (hasClick && !role && el.querySelector(FOCUSABLE)) continue;
      pseudo.push(target(el));
      if (pseudo.length >= 20) break;
    }
    return { candidates: baseline.size, pseudoInteractive: pseudo };
  }

  function readFocus() {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) return null;
    const key = el.getAttribute('data-ap-k');
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let offscreen = rect.width < 2 || rect.height < 2 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= vw || rect.top >= vh
      || getComputedStyle(el).clipPath === 'inset(50%)';
    // A visually hidden radio or checkbox is fine when its label is on screen.
    if (offscreen && el.matches('input[type="radio"], input[type="checkbox"]')) {
      const labels = (el as HTMLInputElement).labels;
      const visibleLabel = labels && Array.from(labels).some(label => {
        const r = label.getBoundingClientRect();
        return r.width >= 2 && r.height >= 2 && r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh;
      });
      if (visibleLabel) offscreen = false;
    }
    const before = key ? baseline.get(key) : undefined;
    const now = styleSignature(el);
    const own = getComputedStyle(el);
    const nativeRing = own.outlineStyle !== 'none' && parseFloat(own.outlineWidth) > 0;
    const indicator = nativeRing || before === undefined || before !== now;

    let covered = 0;
    let coveredBy: Element | null = null;
    if (!offscreen) {
      const inset = 2;
      const points: Array<[number, number]> = [
        [rect.left + rect.width / 2, rect.top + rect.height / 2],
        [rect.left + inset, rect.top + inset],
        [rect.right - inset, rect.top + inset],
        [rect.left + inset, rect.bottom - inset],
        [rect.right - inset, rect.bottom - inset],
      ];
      for (const [x, y] of points) {
        if (x < 0 || y < 0 || x >= vw || y >= vh) continue;
        const top = document.elementFromPoint(x, y);
        if (!top || top === el || el.contains(top) || top.contains(el)) continue;
        let node: Element | null = top;
        let fixed = false;
        while (node && node !== document.body) {
          const position = getComputedStyle(node).position;
          if (position === 'fixed' || position === 'sticky') { fixed = true; break; }
          node = node.parentElement;
        }
        if (fixed) {
          covered++;
          coveredBy = node;
        }
      }
    }
    return {
      ...target(el),
      key,
      tag: el.tagName.toLowerCase(),
      container: el.tagName === 'IFRAME' || !!(el as HTMLElement).shadowRoot,
      inDialog: !!el.closest(DIALOG),
      indicator,
      offscreen,
      obscured: covered === 0 ? 'none' : covered >= 5 ? 'full' : 'partial',
      obscuredBy: coveredBy ? selectorFor(coveredBy) : null,
    };
  }

  // ---- popups ----
  const DIALOG = '[role="dialog"], [role="alertdialog"], dialog, [aria-modal="true"]';
  let popupRoots: Element[] = [];

  function isTabbable(el: Element): boolean {
    return isVisible(el) && (el as HTMLElement).tabIndex >= 0 && !(el as HTMLButtonElement).disabled && !el.closest('[inert]');
  }

  function outermostFixed(el: Element): Element | null {
    let found: Element | null = null;
    for (let node: Element | null = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      if (getComputedStyle(node).position === 'fixed') found = node;
    }
    return found;
  }

  /** Remember `roots` as the open popup, unless they hold the page itself (an app shell can be one fixed layer). */
  function asPopup(roots: Element[]) {
    const within = (el: Element) => roots.some(root => root.contains(el));
    const tabbable = Array.from(document.querySelectorAll(FOCUSABLE)).filter(isTabbable);
    const inside = tabbable.filter(within);
    const outside = tabbable.length - inside.length;
    const holdsPage = roots.some(root => root.querySelector('main, [role="main"]'));
    if (outside === 0 || (holdsPage && inside.length >= outside)) return null;
    popupRoots = roots;
    // Describe the part people see, not the backdrop.
    const main = roots.flatMap(root => (root.matches(DIALOG) ? [root] : Array.from(root.querySelectorAll(DIALOG)).filter(isVisible)))[0]
      ?? roots.find(root => root.querySelector(FOCUSABLE)) ?? roots[0];
    const heading = main.querySelector('h1, h2, h3, h4, [role="heading"]');
    const label = main.getAttribute('aria-label') || textOf(heading) || accessibleLabel(main);
    return { ...target(main), label: label.slice(0, 80), controls: inside.length };
  }

  /** The popup whose fixed layer covers the whole window, or null. */
  function coveringPopup() {
    const roots = new Set<Element>();
    for (const x of [0.05, 0.5, 0.95]) {
      for (const y of [0.05, 0.5, 0.95]) {
        const hit = document.elementFromPoint(window.innerWidth * x, window.innerHeight * y);
        const layer = hit && outermostFixed(hit);
        if (!layer) return null;
        roots.add(layer);
      }
    }
    // A fixed header plus a fixed footer can also meet every point; one layer has to fill the window.
    const fills = Array.from(roots).some(root => {
      if (root.matches('dialog:modal')) return true; // its backdrop is not part of its box
      const rect = root.getBoundingClientRect();
      return rect.width >= window.innerWidth * 0.95 && rect.height >= window.innerHeight * 0.95;
    });
    return fills ? asPopup(Array.from(roots)) : null;
  }

  /** The popup that keeps Tab inside it: every visited element is in one layer and the page behind was never reached. */
  function trappingPopup(visited: string[]) {
    const active = document.activeElement;
    const layer = active && (active.closest(DIALOG) ?? outermostFixed(active));
    if (!layer) return null;
    const recent = visited.slice(-3).map(key => document.querySelector(`[data-ap-k="${key}"]`));
    if (!recent.every(el => el && layer.contains(el))) return null;
    const seen = new Set(visited);
    const missed = Array.from(document.querySelectorAll('[data-ap-k]'))
      .filter(el => !layer.contains(el) && isTabbable(el) && !seen.has(el.getAttribute('data-ap-k')!));
    return missed.length > 0 ? asPopup([layer]) : null;
  }

  function focusInPopup(): boolean {
    return popupRoots.some(root => root.contains(document.activeElement));
  }

  function popupIsOpen(): boolean {
    return popupRoots.some(root => root.isConnected && isVisible(root) && getComputedStyle(root).opacity !== '0');
  }

  /** Put focus on the popup's close button. Never picks a link, a submit button or a choice such as "Accept". */
  function focusCloseButton(): boolean {
    const closes = /^(close|dismiss)( (this|the|dialog|modal|pop-?up|window|banner|overlay|message|notification|alert|form|panel|button))*$|^(no,? thanks|not now|maybe later)\W*$|^[×✕✖x]$/i;
    for (const root of popupRoots) {
      for (const el of Array.from(root.querySelectorAll('button, [role="button"], input[type="button"]'))) {
        if (!isTabbable(el)) continue;
        const button = el as HTMLButtonElement;
        if (button.form && button.type === 'submit') continue;
        const icon = el.querySelector('[aria-label], title, img[alt]');
        const name = accessibleLabel(el) || (el as HTMLInputElement).value || icon?.getAttribute('aria-label') || icon?.getAttribute('alt') || textOf(icon);
        if (!closes.test(name.trim())) continue;
        button.focus();
        return document.activeElement === el;
      }
    }
    return false;
  }

  /** Last resort, so that the page behind can still be tested. */
  function hidePopup() {
    for (const root of popupRoots) (root as HTMLElement).style.setProperty('display', 'none', 'important');
    const main = document.querySelector('main, [role="main"]');
    for (const el of Array.from(document.querySelectorAll('[inert]'))) {
      if (el.parentElement === document.body || (main && el.contains(main))) el.removeAttribute('inert');
    }
  }

  function unreached(visited: string[]) {
    const seen = new Set(visited);
    const out: ReturnType<typeof target>[] = [];
    for (const el of Array.from(document.querySelectorAll('[data-ap-k]'))) {
      const key = el.getAttribute('data-ap-k')!;
      if (seen.has(key) || !baseline.has(key) || !isVisible(el)) continue;
      if ((el as HTMLButtonElement).disabled || el.closest('[inert], [aria-hidden="true"]')) continue;
      const tabindex = el.getAttribute('tabindex');
      if (tabindex !== '-1') continue; // only report elements deliberately removed from the Tab order
      if (!el.matches('a[href], button, input, select, textarea, summary, [role="button"], [role="link"], [role="tab"]')) continue;
      out.push(target(el));
      if (out.length >= 15) break;
    }
    return out;
  }

  // ---- reflow ----
  const REFLOW_EXCEPTIONS = 'table, pre, code, svg, canvas, video, iframe, map, object, embed, [role="img"], [role="application"], [role="grid"], [role="toolbar"], [role="table"], math';
  function reflow(): ReflowResult {
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const scrollWidth = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
    const overflow = scrollWidth > vw + 2;
    const offenders: ReturnType<typeof target>[] = [];
    let onlyExceptions = true;
    if (overflow) {
      const wide = Array.from(document.body.querySelectorAll('*')).filter(el => {
        if (!isVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.right > vw + 2 && rect.left < vw;
      });
      // Report the deepest elements that overflow; their ancestors only overflow because of them.
      const leaves = wide.filter(el => !wide.some(other => other !== el && el.contains(other)));
      for (const el of leaves) {
        const exception = el.closest(REFLOW_EXCEPTIONS);
        if (!exception) onlyExceptions = false;
        const reportEl = exception || el;
        const t = target(reportEl);
        if (!offenders.some(o => o.selector === t.selector)) offenders.push(t);
        if (offenders.length >= 5) break;
      }
      if (leaves.length === 0) onlyExceptions = false;
    }
    return { overflow, scrollWidth, viewportWidth: vw, offenders, onlyExceptions: overflow && onlyExceptions };
  }

  // ---- text spacing ----
  function clippedTextElements(): Element[] {
    const out: Element[] = [];
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
      const hasText = Array.from(el.childNodes).some(n => n.nodeType === 3 && (n.textContent || '').trim().length > 1);
      if (!hasText || !isVisible(el)) continue;
      const style = getComputedStyle(el);
      const clipsY = /hidden|clip/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2;
      const clipsX = /hidden|clip/.test(style.overflowX) && el.scrollWidth > el.clientWidth + 2 && style.textOverflow !== 'ellipsis';
      if (clipsY || clipsX) out.push(el);
    }
    return out;
  }
  let clippedBefore = new Set<Element>();
  function textSpacingBefore() {
    clippedBefore = new Set(clippedTextElements());
    const style = document.createElement('style');
    style.id = '__ap-text-spacing';
    style.textContent = '*{line-height:1.5!important;letter-spacing:0.12em!important;word-spacing:0.16em!important}p{margin-bottom:2em!important}';
    document.head.appendChild(style);
  }
  function textSpacingAfter() {
    const after = clippedTextElements().filter(el => !clippedBefore.has(el));
    document.getElementById('__ap-text-spacing')?.remove();
    const leaves = after.filter(el => !after.some(other => other !== el && el.contains(other)));
    return leaves.slice(0, 10).map(target);
  }

  // ---- autocomplete (1.3.5) ----
  const PURPOSES: Array<[RegExp, string]> = [
    [/e-?mail/i, 'email'],
    [/(phone|mobile|cell|tel\b|telephone)/i, 'tel'],
    [/(first|given|fore)[\s_-]?name|\bfname\b/i, 'given-name'],
    [/(last|family|sur)[\s_-]?name|\blname\b/i, 'family-name'],
    [/middle[\s_-]?name/i, 'additional-name'],
    [/^(full[\s_-]?)?name$|your name/i, 'name'],
    [/user[\s_-]?name|login[\s_-]?id/i, 'username'],
    [/(street|address[\s_-]?(line)?[\s_-]?1|^address$)/i, 'address-line1'],
    [/address[\s_-]?(line)?[\s_-]?2|apt|suite/i, 'address-line2'],
    [/\bcity\b|town/i, 'address-level2'],
    [/\bstate\b|province|region/i, 'address-level1'],
    [/zip|postal|post[\s_-]?code/i, 'postal-code'],
    [/\bcountry\b/i, 'country-name'],
    [/(birth|dob\b|date of birth)/i, 'bday'],
    [/organi[sz]ation|company/i, 'organization'],
    [/job[\s_-]?title/i, 'organization-title'],
  ];
  const VALID_TOKENS = new Set(['name', 'honorific-prefix', 'given-name', 'additional-name', 'family-name', 'honorific-suffix', 'nickname',
    'username', 'new-password', 'current-password', 'one-time-code', 'organization-title', 'organization', 'street-address',
    'address-line1', 'address-line2', 'address-line3', 'address-level4', 'address-level3', 'address-level2', 'address-level1',
    'country', 'country-name', 'postal-code', 'cc-name', 'cc-given-name', 'cc-additional-name', 'cc-family-name', 'cc-number',
    'cc-exp', 'cc-exp-month', 'cc-exp-year', 'cc-csc', 'cc-type', 'transaction-currency', 'transaction-amount', 'language', 'bday',
    'bday-day', 'bday-month', 'bday-year', 'sex', 'url', 'photo', 'tel', 'tel-country-code', 'tel-national', 'tel-area-code',
    'tel-local', 'tel-local-prefix', 'tel-local-suffix', 'tel-extension', 'email', 'impp']);

  function autocomplete() {
    const findings: AutocompleteFinding[] = [];
    const fields = document.querySelectorAll('input, select, textarea');
    for (const el of Array.from(fields)) {
      const input = el as HTMLInputElement;
      const type = (input.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'file', 'search', 'range', 'color'].includes(type)) continue;
      if (input.disabled || input.readOnly || !isVisible(el)) continue;
      const label = accessibleLabel(el).toLowerCase();
      const nameish = `${input.name || ''} ${input.id || ''}`.toLowerCase();
      let expected: string | null = null;
      let basis: 'label' | 'name' = 'label';
      if (type === 'email') expected = 'email';
      else if (type === 'tel') expected = 'tel';
      else if (type === 'password') expected = /new|confirm|create|choose/.test(label + nameish) ? 'new-password' : 'current-password';
      if (!expected) {
        for (const [pattern, token] of PURPOSES) {
          if (label && pattern.test(label)) { expected = token; break; }
        }
      }
      if (!expected) {
        for (const [pattern, token] of PURPOSES) {
          if (pattern.test(nameish)) { expected = token; basis = 'name'; break; }
        }
      }
      if (!expected) continue;
      // Skip search-like or clearly non-personal fields ("search by name", "employer email").
      if (/search|filter|employer|company email|recipient|friend|reference|emergency/.test(label)) continue;
      const raw = (input.getAttribute('autocomplete') || '').trim().toLowerCase();
      const tokens = raw.split(/\s+/).filter(Boolean);
      const hasPurpose = tokens.some(token => VALID_TOKENS.has(token));
      if (hasPurpose) continue;
      findings.push({ ...target(el), expected, actual: raw || null, basis });
      if (findings.length >= 20) break;
    }
    return findings;
  }

  // ---- field border contrast (1.4.11) ----
  function fieldContrast() {
    const out: FieldContrastFinding[] = [];
    const fields = document.querySelectorAll('input, select, textarea');
    for (const el of Array.from(fields)) {
      const input = el as HTMLInputElement;
      const type = (input.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'range', 'color', 'file'].includes(type)) continue;
      if (input.disabled || !isVisible(el)) continue;
      const style = getComputedStyle(el);
      const surround = backgroundBehind(el.parentElement);
      if (!surround) continue;
      if (style.backgroundImage && style.backgroundImage !== 'none') continue;
      const ownBg = parseColor(style.backgroundColor);
      const fill = ownBg && ownBg[3] > 0 ? blend(ownBg, surround) : surround;
      if (contrast(fill, surround) >= 3) continue; // boundary shown by the fill
      const sides: Array<['Top' | 'Bottom' | 'Left' | 'Right']> = [['Top'], ['Bottom'], ['Left'], ['Right']];
      let best = 0;
      let bestColor: Rgba | null = null;
      for (const [side] of sides) {
        const width = parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`));
        const styleName = style.getPropertyValue(`border-${side.toLowerCase()}-style`);
        if (!width || styleName === 'none' || styleName === 'hidden') continue;
        const color = parseColor(style.getPropertyValue(`border-${side.toLowerCase()}-color`));
        if (!color) continue;
        const ratio = contrast(blend(color, surround), surround);
        if (ratio > best) { best = ratio; bestColor = color; }
      }
      const shadow = style.boxShadow && style.boxShadow !== 'none';
      if (best >= 3 || (best === 0 && shadow)) continue;
      out.push({
        ...target(el),
        ratio: Math.round(best * 100) / 100,
        border: bestColor ? hex(bestColor) : 'none',
        background: hex(surround),
      });
      if (out.length >= 10) break;
    }
    return out;
  }

  // ---- inventory ----
  function inventory(): PageInventory {
    const iframes = Array.from(document.querySelectorAll('iframe'));
    const mediaEmbeds = iframes.filter(f => /youtube|youtu\.be|vimeo|wistia|loom|dailymotion|brightcove|jwplayer|soundcloud|spotify|podcast/i.test(f.src)).length
      + document.querySelectorAll('object, embed').length;
    const media = Array.from(document.querySelectorAll('video, audio')) as HTMLMediaElement[];
    const navRoot = document.querySelector('nav, [role="navigation"]') || document.querySelector('header, [role="banner"]');
    const navLinks = navRoot
      ? Array.from(navRoot.querySelectorAll('a[href]')).filter(isVisible).map(a => textOf(a).toLowerCase()).filter(Boolean).slice(0, 40)
      : [];
    const helpItems: string[] = [];
    for (const el of Array.from(document.querySelectorAll('a[href], button'))) {
      const text = textOf(el).toLowerCase();
      const href = (el.getAttribute('href') || '').toLowerCase();
      if (/^(contact( us)?|help|support|faq|faqs|help center|live chat|chat with us|get help|customer service)$/.test(text) || href.startsWith('tel:') || href.startsWith('mailto:')) {
        const key = text || href.replace(/^(tel:|mailto:).*/, '$1');
        if (!helpItems.includes(key)) helpItems.push(key);
      }
    }
    let longAnimations = 0;
    try {
      longAnimations = document.getAnimations().filter(a => {
        const timing = a.effect?.getComputedTiming();
        if (!timing || a.playState !== 'running') return false;
        return timing.iterations === Infinity || (Number(timing.endTime) || 0) > 5000;
      }).length;
    } catch { /* getAnimations unsupported */ }
    const landmarks = Array.from(document.querySelectorAll('header, nav, main, footer, aside, [role="banner"], [role="navigation"], [role="main"], [role="contentinfo"], [role="complementary"], [role="search"]'))
      .map(el => el.getAttribute('role') || el.tagName.toLowerCase());
    return {
      title: document.title.trim(),
      lang: document.documentElement.getAttribute('lang'),
      videos: document.querySelectorAll('video').length,
      audios: document.querySelectorAll('audio').length,
      mediaEmbeds,
      autoplayMedia: media.filter(m => m.autoplay).length,
      liveMediaHints: document.querySelectorAll('video[src*="m3u8"], video source[src*="m3u8"], [class*="livestream"], [class*="live-stream"]').length,
      formControls: Array.from(document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]), select, textarea')).filter(isVisible).length,
      passwordFields: document.querySelectorAll('input[type="password"]').length,
      captcha: !!document.querySelector('.g-recaptcha, .h-captcha, .cf-turnstile, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="turnstile"]'),
      longAnimations,
      carousels: document.querySelectorAll('[class*="carousel"], [class*="slider"], [class*="swiper"], [aria-roledescription="carousel"]').length,
      marquees: document.querySelectorAll('marquee, blink').length,
      metaRefresh: !!document.querySelector('meta[http-equiv="refresh" i]'),
      searchForm: !!document.querySelector('[role="search"], input[type="search"], form input[name="q"], form input[name="s"], form input[name="search"], form input[name="query"]'),
      sitemapLink: Array.from(document.querySelectorAll('a[href]')).some(a => /site ?map/i.test(textOf(a)) || /sitemap/i.test(a.getAttribute('href') || '')),
      navLinks,
      helpItems: helpItems.slice(0, 10),
      landmarks: Array.from(new Set(landmarks)),
      headings: document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]').length,
    };
  }

  window.__apProbe = {
    settleMotion,
    prepareKeyboard,
    readFocus,
    coveringPopup,
    trappingPopup,
    focusInPopup,
    popupIsOpen,
    focusCloseButton,
    hidePopup,
    unreached,
    reflow,
    textSpacingBefore,
    textSpacingAfter,
    autocomplete,
    fieldContrast,
    inventory,
  };
}
