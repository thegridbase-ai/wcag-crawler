import type { Page } from 'playwright';
import { logger } from '../utils/logger.js';
import { isCriterionInScope, type WcagTarget } from '../standards/scope.js';
import {
  installProbes,
  type AutocompleteFinding,
  type FieldContrastFinding,
  type FocusStop,
  type KeyboardPrep,
  type OpenPopup,
  type PageInventory,
  type ProbeTarget,
  type ReflowResult,
} from './page-probes.js';
import { readVirtually } from './virtual-reader.js';

/**
 * Checks that go past axe-core: a real keyboard walk with Tab presses, focus
 * visibility and obscuring, reflow at 320 CSS px, text spacing, input purpose
 * (autocomplete) and form field border contrast. Each produces failures (with
 * a selector, like an axe violation) or items for human review.
 */

export interface DeepFinding {
  ruleId: string;
  criterion: string;
  impact: 'critical' | 'serious' | 'moderate' | 'minor';
  help: string;
  description: string;
  helpUrl: string;
  target: ProbeTarget;
  failureSummary: string;
}

export interface ReviewItem {
  source: string;
  ruleId: string;
  criteria: string[];
  message: string;
  helpUrl?: string;
  count: number;
  samples: ProbeTarget[];
}

export interface PopupSummary {
  label: string;
  /** How it was closed; 'forced' means the scanner had to hide it, null that it stayed open. */
  closedWith: 'escape' | 'button' | 'forced' | null;
}

export interface KeyboardSummary {
  stops: number;
  completed: boolean;
  trap: boolean;
  skipLink: 'ok' | 'hidden' | 'missing';
  order: Array<{ label: string; selector: string; indicator: boolean }>;
  /** Popups that covered the page or kept focus inside, in the order they were met. */
  popups?: PopupSummary[];
}

export interface DeepCheckResult {
  ran: string[];
  findings: DeepFinding[];
  reviews: ReviewItem[];
  inventory: PageInventory | null;
  keyboard: KeyboardSummary | null;
  reflow: { overflow: boolean; scrollWidth: number } | null;
  readingOrder: string[] | null;
}

export interface DeepCheckOptions {
  target: WcagTarget;
  readingOrder: boolean;
  maxTabStops?: number;
}

const UNDERSTANDING: Record<string, string> = {
  '1.3.5': 'identify-input-purpose',
  '1.4.10': 'reflow',
  '1.4.11': 'non-text-contrast',
  '1.4.12': 'text-spacing',
  '2.1.1': 'keyboard',
  '2.1.2': 'no-keyboard-trap',
  '2.4.1': 'bypass-blocks',
  '2.4.3': 'focus-order',
  '2.4.7': 'focus-visible',
  '2.4.11': 'focus-not-obscured-minimum',
  '2.4.12': 'focus-not-obscured-enhanced',
  '3.2.1': 'on-focus',
};

export function understandingUrl(criterion: string): string {
  const slug = UNDERSTANDING[criterion];
  return slug
    ? `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`
    : 'https://www.w3.org/WAI/WCAG22/quickref/';
}

interface RuleDef {
  criterion: string;
  impact: DeepFinding['impact'];
  help: string;
  description: string;
}

export const DEEP_RULES: Record<string, RuleDef> = {
  'ap-focus-not-visible': {
    criterion: '2.4.7', impact: 'serious',
    help: 'Focused element must show a visible focus indicator',
    description: 'Ensures keyboard users can see which element has focus. Found by pressing Tab and comparing the element\'s focused and unfocused styles.',
  },
  'ap-focus-obscured': {
    criterion: '2.4.11', impact: 'serious',
    help: 'Focused element must not be completely hidden by sticky or fixed content',
    description: 'Ensures sticky headers, cookie banners and chat widgets do not cover the element that has keyboard focus.',
  },
  'ap-focus-partly-obscured': {
    criterion: '2.4.12', impact: 'moderate',
    help: 'Focused element should not be partly hidden by author content',
    description: 'Part of the focused element is covered by fixed or sticky content.',
  },
  'ap-keyboard-trap': {
    criterion: '2.1.2', impact: 'critical',
    help: 'Keyboard focus must not get stuck',
    description: 'Pressing Tab and Escape could not move focus away from this element or group.',
  },
  'ap-not-keyboard-operable': {
    criterion: '2.1.1', impact: 'serious',
    help: 'Interactive element must be reachable with the keyboard',
    description: 'The element acts as a control (click handler or interactive role) but cannot receive keyboard focus.',
  },
  'ap-context-change-on-focus': {
    criterion: '3.2.1', impact: 'serious',
    help: 'Receiving focus must not change the page',
    description: 'Moving focus onto an element with Tab navigated to another page.',
  },
  'ap-reflow': {
    criterion: '1.4.10', impact: 'serious',
    help: 'Content must reflow at 320 CSS px without horizontal scrolling',
    description: 'At 320 CSS px wide (400% zoom) the page scrolls sideways because of this element.',
  },
  'ap-text-spacing-clipped': {
    criterion: '1.4.12', impact: 'moderate',
    help: 'Text must not be cut off when users increase text spacing',
    description: 'With WCAG text spacing applied (line height 1.5, paragraph spacing 2em, letter spacing 0.12em, word spacing 0.16em) this text is clipped.',
  },
  'ap-autocomplete-missing': {
    criterion: '1.3.5', impact: 'moderate',
    help: 'Fields that collect the user\'s own details need an autocomplete purpose',
    description: 'The field collects personal information but has no valid autocomplete token. autocomplete="off" passes HTML validation but fails 1.3.5.',
  },
  'ap-field-border-contrast': {
    criterion: '1.4.11', impact: 'serious',
    help: 'Form field boundaries need 3:1 contrast against the background',
    description: 'The field\'s border and fill are too faint against the surrounding colour for users with low vision to find it.',
  },
};

function finding(ruleId: keyof typeof DEEP_RULES, target: ProbeTarget, failureSummary: string): DeepFinding {
  const rule = DEEP_RULES[ruleId];
  return {
    ruleId,
    criterion: rule.criterion,
    impact: rule.impact,
    help: rule.help,
    description: rule.description,
    helpUrl: understandingUrl(rule.criterion),
    target,
    failureSummary,
  };
}

/** Source evaluated in the page; the `__name` shim covers esbuild/tsx name helpers in serialised code. */
const PROBE_SCRIPT = `(() => { const __name = (t) => t; (${installProbes.toString()})(); })()`;

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>(resolve => { timer = setTimeout(() => resolve(fallback), ms); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function runDeepChecks(page: Page, options: DeepCheckOptions): Promise<DeepCheckResult> {
  const result: DeepCheckResult = {
    ran: [],
    findings: [],
    reviews: [],
    inventory: null,
    keyboard: null,
    reflow: null,
    readingOrder: null,
  };
  const inScope = (criterion: string) => isCriterionInScope(criterion, options.target);
  const push = (f: DeepFinding) => {
    if (inScope(f.criterion)) result.findings.push(f);
  };

  try {
    await page.evaluate(PROBE_SCRIPT);
  } catch (error) {
    logger.warn('Deep checks could not start', { error: (error as Error).message });
    return result;
  }

  // Static probes at the scan viewport.
  try {
    result.inventory = await page.evaluate(() => window.__apProbe.inventory()) as PageInventory;
    result.ran.push('inventory');
  } catch (error) {
    logger.warn('Inventory probe failed', { error: (error as Error).message });
  }

  try {
    const fields = await page.evaluate(() => window.__apProbe.autocomplete()) as AutocompleteFinding[];
    result.ran.push('autocomplete');
    const reviewSamples: ProbeTarget[] = [];
    for (const field of fields) {
      const current = field.actual ? `autocomplete="${field.actual}"` : 'no autocomplete attribute';
      if (field.basis === 'label') {
        push(finding('ap-autocomplete-missing', field,
          `Field "${field.label || field.selector}" looks like it collects the user's ${field.expected}, but has ${current}. Add autocomplete="${field.expected}".`));
      } else {
        reviewSamples.push(field);
      }
    }
    if (reviewSamples.length && inScope('1.3.5')) {
      result.reviews.push({
        source: 'autocomplete', ruleId: 'ap-autocomplete-review', criteria: ['1.3.5'],
        message: 'These fields are named like personal data (by name or id) but have no autocomplete purpose. Check whether they collect the user\'s own details.',
        helpUrl: understandingUrl('1.3.5'), count: reviewSamples.length, samples: reviewSamples.slice(0, 5),
      });
    }
  } catch (error) {
    logger.warn('Autocomplete probe failed', { error: (error as Error).message });
  }

  try {
    const fields = await page.evaluate(() => window.__apProbe.fieldContrast()) as FieldContrastFinding[];
    result.ran.push('field-contrast');
    for (const field of fields) {
      push(finding('ap-field-border-contrast', field,
        `Field boundary contrast is ${field.ratio}:1 (border ${field.border} on ${field.background}); 3:1 is required.`));
    }
  } catch (error) {
    logger.warn('Field contrast probe failed', { error: (error as Error).message });
  }

  if (options.readingOrder) {
    result.readingOrder = await readVirtually(page);
    if (result.readingOrder) result.ran.push('reading-order');
  }

  // The inventory reads running animations, so this comes after it.
  try {
    await page.evaluate(() => window.__apProbe.settleMotion());
  } catch (error) {
    logger.warn('Could not turn off page motion', { error: (error as Error).message });
  }

  // Keyboard walk with real Tab presses.
  try {
    const keyboard = await withTimeout(walkKeyboard(page, options, push, result), WALK_BUDGET_MS + 6000, null);
    if (keyboard) {
      result.keyboard = keyboard;
      result.ran.push('keyboard');
    }
  } catch (error) {
    logger.warn('Keyboard walk failed', { error: (error as Error).message });
  }

  // Text spacing (1.4.12).
  try {
    await page.evaluate(() => window.__apProbe.textSpacingBefore());
    await page.waitForTimeout(150);
    const clipped = await page.evaluate(() => window.__apProbe.textSpacingAfter()) as ProbeTarget[];
    result.ran.push('text-spacing');
    for (const el of clipped) {
      push(finding('ap-text-spacing-clipped', el, `Text "${el.label.slice(0, 60)}" is cut off when WCAG text spacing is applied (overflow hidden on a fixed-size box).`));
    }
  } catch (error) {
    logger.warn('Text spacing probe failed', { error: (error as Error).message });
  }

  // Reflow at 320 CSS px (1.4.10).
  const viewport = page.viewportSize();
  try {
    await page.setViewportSize({ width: 320, height: 256 });
    await page.waitForTimeout(400);
    const reflow = await page.evaluate(() => window.__apProbe.reflow()) as ReflowResult;
    result.ran.push('reflow');
    result.reflow = { overflow: reflow.overflow, scrollWidth: reflow.scrollWidth };
    if (reflow.overflow && reflow.onlyExceptions) {
      if (inScope('1.4.10')) {
        result.reviews.push({
          source: 'reflow', ruleId: 'ap-reflow-review', criteria: ['1.4.10'],
          message: `At 320 CSS px the page is ${reflow.scrollWidth}px wide, but only because of tables, code, media or other content that may need two-dimensional layout. Check whether it is essential.`,
          helpUrl: understandingUrl('1.4.10'), count: reflow.offenders.length, samples: reflow.offenders,
        });
      }
    } else if (reflow.overflow) {
      for (const el of reflow.offenders) {
        push(finding('ap-reflow', el, `At 320 CSS px wide the page is ${reflow.scrollWidth}px wide; this element extends past the viewport.`));
      }
    }
  } catch (error) {
    logger.warn('Reflow probe failed', { error: (error as Error).message });
  } finally {
    if (viewport) await page.setViewportSize(viewport).catch(() => {});
  }

  return result;
}

/** Time for the Tab walk, popups included; what was seen by then is still reported. */
const WALK_BUDGET_MS = 22000;
const MAX_POPUPS = 2;

async function walkKeyboard(
  page: Page,
  options: DeepCheckOptions,
  push: (f: DeepFinding) => void,
  result: DeepCheckResult,
): Promise<KeyboardSummary> {
  const deadline = Date.now() + WALK_BUDGET_MS;
  const popups: PopupSummary[] = [];

  for (;;) {
    const walk = await walkPage(page, options, push, result, deadline, popups.length < MAX_POPUPS);
    const summary = popups.length > 0 ? { ...walk.summary, popups } : walk.summary;
    if (!walk.popup) {
      // Hiding a popup does not remove a script that keeps focus, so Tab may still go nowhere.
      const last = popups[popups.length - 1];
      if (last?.closedWith === 'forced' && summary.stops === 0) {
        last.closedWith = null;
        reviewBlockedTest(last.label, []);
      }
      return summary;
    }

    const { label } = walk.popup;
    const closedWith = await closePopup(page);
    popups.push({ label, closedWith });
    if (closedWith === 'forced' || closedWith === null) {
      result.reviews.push({
        source: 'keyboard', ruleId: 'ap-dialog-focus-review', criteria: ['2.1.2'],
        message: `${popupName(label)} did not close with Escape, and no close button was found. Check that keyboard users can close it and return to the page.`,
        helpUrl: understandingUrl('2.1.2'), count: 1, samples: [walk.popup],
      });
    }
    if (closedWith === null) {
      reviewBlockedTest(label, [walk.popup]);
      return { ...walk.summary, popups };
    }
    // Start again from the top of the page that the popup was covering.
  }

  function reviewBlockedTest(label: string, samples: ProbeTarget[]) {
    result.reviews.push({
      source: 'keyboard', ruleId: 'ap-popup-blocked-test', criteria: ['2.1.1', '2.4.3', '2.4.7'],
      message: `${popupName(label)} stayed in the way, so the keyboard test did not reach the page behind it. Test that page by hand.`,
      helpUrl: understandingUrl('2.1.1'), count: 1, samples,
    });
  }
}

function popupName(label: string): string {
  return label ? `The popup "${label}"` : 'A popup';
}

interface Walk {
  summary: KeyboardSummary;
  /** Set when a popup stopped the walk. */
  popup: OpenPopup | null;
}

async function walkPage(
  page: Page,
  options: DeepCheckOptions,
  push: (f: DeepFinding) => void,
  result: DeepCheckResult,
  deadline: number,
  handlePopups: boolean,
): Promise<Walk> {
  const maxStops = options.maxTabStops ?? 80;
  const prep = await page.evaluate(() => window.__apProbe.prepareKeyboard()) as KeyboardPrep;
  const covering = async () => (handlePopups
    ? await page.evaluate(() => window.__apProbe.coveringPopup()) as OpenPopup | null
    : null);

  let popup: OpenPopup | null = await covering();
  await page.evaluate(() => {
    if (!window.__apProbe.focusInPopup()) {
      // Focusing the body, not only blurring, makes the next Tab start at the top of the page.
      const { body } = document;
      const tabindex = body.getAttribute('tabindex');
      body.tabIndex = -1;
      body.focus({ preventScroll: true });
      if (tabindex === null) body.removeAttribute('tabindex'); else body.setAttribute('tabindex', tabindex);
    }
    window.scrollTo(0, 0);
  });

  const startUrl = page.url();
  const stops: FocusStop[] = [];
  const visited: string[] = [];
  let completed = false;
  let trap = false;
  let firstId: string | null = null;
  let prevId: string | null = null;
  let repeat = 0;
  let containerRepeat = 0;
  let emptyPresses = 0;
  const noIndicator: FocusStop[] = [];

  /** True when Tab is kept inside a popup while the page behind it was never reached. */
  const keptInPopup = async (): Promise<boolean> => {
    if (!handlePopups) return false;
    popup = await page.evaluate((keys: string[]) => window.__apProbe.trappingPopup(keys), visited) as OpenPopup | null;
    return popup !== null;
  };

  for (let i = 0; i < maxStops && Date.now() < deadline; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(40);

    if (page.url() !== startUrl) {
      const previous = stops[stops.length - 1];
      if (previous) {
        push(finding('ap-context-change-on-focus', previous,
          `Pressing Tab from "${previous.label || previous.selector}" navigated to ${page.url()}.`));
      }
      break;
    }

    const stop = await page.evaluate(() => window.__apProbe.readFocus()) as FocusStop | null;
    if (!stop) {
      if (stops.length > 0) { completed = true; break; }
      if (++emptyPresses > 3) break;
      continue;
    }
    const id = stop.key ?? stop.selector;

    if (id === prevId) {
      if (stop.container) {
        if (++containerRepeat > 60) break; // walking inside an iframe or shadow root
        continue;
      }
      if (++repeat >= 3) {
        if (popup || await keptInPopup()) break;
        const escaped = await tryEscape(page, id);
        if (!escaped) {
          trap = true;
          push(finding('ap-keyboard-trap', stop, `Focus stayed on "${stop.label || stop.selector}" after repeated Tab and Escape presses.`));
        }
        break;
      }
      continue;
    }
    repeat = 0;
    containerRepeat = 0;

    if (firstId !== null && id === firstId) {
      completed = popup !== null || !(await keptInPopup());
      break;
    }
    if (firstId === null) firstId = id;

    // A popup can also open during the walk. Everything behind it is covered, which is one problem, not one per element.
    if (!popup && stop.obscured === 'full') popup = await covering();
    if (popup && !(await page.evaluate(() => window.__apProbe.focusInPopup()))) {
      push(finding('ap-focus-obscured', popup,
        `${popupName(popup.label)} covers the page, but keyboard focus stays on the page behind it ("${stop.label || stop.selector}"), where users cannot see it. Move focus into the popup when it opens, and back to the page when it closes.`));
      // 2.4.11 is new in 2.2; under 2.0 and 2.1 the same problem is a question of focus order.
      if (!isCriterionInScope('2.4.11', options.target) && isCriterionInScope('2.4.3', options.target)) {
        result.reviews.push({
          source: 'keyboard', ruleId: 'ap-popup-focus-review', criteria: ['2.4.3'],
          message: `${popupName(popup.label)} covers the page, but keyboard focus stays on the page behind it. Check that focus moves into the popup when it opens.`,
          helpUrl: understandingUrl('2.4.3'), count: 1, samples: [popup],
        });
      }
      break;
    }

    prevId = id;
    stops.push(stop);
    visited.push(id);

    // A small group that keeps cycling while most of the page was never reached.
    if (stops.length >= 16) {
      const recent = new Set(visited.slice(-12));
      const unique = new Set(visited).size;
      if (recent.size <= 3 && unique < Math.max(6, prep.candidates * 0.5)) {
        if (popup || await keptInPopup()) break;
        const escaped = await tryEscape(page, id);
        if (!escaped && stop.inDialog) {
          if (isCriterionInScope('2.1.2', options.target)) {
            result.reviews.push({
              source: 'keyboard', ruleId: 'ap-dialog-focus-review', criteria: ['2.1.2'],
              message: `Focus cycles inside an open dialog and Escape did not close it. Check that a keyboard-operable close button returns focus to the page.`,
              helpUrl: understandingUrl('2.1.2'), count: 1, samples: [stop],
            });
          }
        } else if (!escaped) {
          trap = true;
          push(finding('ap-keyboard-trap', stop, `Tab cycled through ${recent.size} element(s) and could not leave them, with Escape tried, while ${prep.candidates - unique} other focusable elements were never reached.`));
        }
        break;
      }
    }

    if (stop.offscreen && !stop.container) {
      push(finding('ap-focus-not-visible', stop, `"${stop.label || stop.selector}" receives focus but stays off-screen or hidden, so sighted keyboard users cannot see it.`));
    } else if (!stop.indicator && !stop.container) {
      noIndicator.push(stop);
    }
    if (stop.obscured === 'full') {
      push(finding('ap-focus-obscured', stop, `"${stop.label || stop.selector}" is completely covered by ${stop.obscuredBy || 'fixed or sticky content'} when focused.`));
    } else if (stop.obscured === 'partial') {
      push(finding('ap-focus-partly-obscured', stop, `"${stop.label || stop.selector}" is partly covered by ${stop.obscuredBy || 'fixed or sticky content'} when focused.`));
    }
  }

  for (const stop of noIndicator.slice(0, 15)) {
    push(finding('ap-focus-not-visible', stop, `No visual change detected when "${stop.label || stop.selector}" receives keyboard focus (outline, shadow, border, colour and background were compared).`));
  }

  const summary: KeyboardSummary = {
    stops: stops.length,
    completed: completed && popup === null,
    trap,
    skipLink: 'missing',
    order: stops.slice(0, 40).map(s => ({ label: s.label, selector: s.selector, indicator: s.indicator && !s.offscreen })),
  };
  // The checks below describe the page itself, so they wait until no popup is in the way.
  if (popup) return { summary, popup };

  for (const el of prep.pseudoInteractive) {
    push(finding('ap-not-keyboard-operable', el,
      `"${el.label || el.selector}" responds to clicks (onclick or an interactive role) but is not focusable. Use a native button or link, or add tabindex="0" and key handling.`));
  }

  // Skip link: the first Tab stop.
  const first = stops[0];
  if (first && first.tag === 'a' && /skip|jump to|main content|go to content/i.test(first.label) && /href="#/.test(first.html)) {
    summary.skipLink = first.offscreen ? 'hidden' : 'ok';
  }
  if (summary.skipLink === 'missing' && isCriterionInScope('2.4.1', options.target)) {
    const landmarks = result.inventory?.landmarks ?? [];
    if (!landmarks.includes('main')) {
      result.reviews.push({
        source: 'keyboard', ruleId: 'ap-bypass-review', criteria: ['2.4.1'],
        message: 'The first Tab stop is not a skip link and the page has no main landmark. Check that users can bypass repeated blocks.',
        helpUrl: understandingUrl('2.4.1'), count: 1, samples: first ? [first] : [],
      });
    }
  }

  if (completed && isCriterionInScope('2.1.1', options.target)) {
    const removed = await page.evaluate((keys: string[]) => window.__apProbe.unreached(keys), visited) as ProbeTarget[];
    if (removed.length) {
      result.reviews.push({
        source: 'keyboard', ruleId: 'ap-removed-from-tab-order', criteria: ['2.1.1'],
        message: 'Visible controls with tabindex="-1" were never reached by Tab. Check that each one is reachable another way (arrow keys in a widget) or is not needed.',
        helpUrl: understandingUrl('2.1.1'), count: removed.length, samples: removed.slice(0, 5),
      });
    }
  }

  return { summary, popup: null };
}

/** Close the popup the way a keyboard user would: Escape, then its close button. Hide it if neither works. */
async function closePopup(page: Page): Promise<PopupSummary['closedWith']> {
  const isOpen = () => page.evaluate(() => window.__apProbe.popupIsOpen()) as Promise<boolean>;
  const closed = async () => {
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(100);
      if (!(await isOpen())) return true;
    }
    return false;
  };

  await page.keyboard.press('Escape');
  if (await closed()) return 'escape';

  if (await page.evaluate(() => window.__apProbe.focusCloseButton())) {
    await page.keyboard.press('Enter');
    if (await closed()) return 'button';
  }

  await page.evaluate(() => window.__apProbe.hidePopup());
  await page.waitForTimeout(100);
  return (await isOpen()) ? null : 'forced';
}

/** Press Escape, then Tab a few times; true when focus reaches an element other than `id`. */
async function tryEscape(page: Page, id: string): Promise<boolean> {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(80);
  const seen = new Set<string>();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(30);
    const stop = await page.evaluate(() => window.__apProbe.readFocus()) as FocusStop | null;
    const current = stop ? (stop.key ?? stop.selector) : 'body';
    seen.add(current);
    if (seen.size > 4 || (current !== id && current === 'body')) return true;
  }
  return seen.size > 4;
}
