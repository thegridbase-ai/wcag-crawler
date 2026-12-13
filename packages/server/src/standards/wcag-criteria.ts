/**
 * WCAG 2.x success criteria catalog.
 *
 * Every criterion carries the version that introduced it, its level, how much
 * of it an automated pass can decide, and a short manual test recipe. The
 * conformance engine uses this to say, criterion by criterion, what was
 * actually tested and what still needs a person.
 */

export type WcagVersion = '2.0' | '2.1' | '2.2';
export type WcagLevel = 'A' | 'AA' | 'AAA';

/**
 * How far automation can go for a criterion:
 * - `auto`: automated checks decide it in practice (still reported as automated evidence).
 * - `partial`: automated checks catch common failures; a person must confirm the rest.
 * - `manual`: no reliable automated signal; only a person can evaluate it.
 */
export type Automation = 'auto' | 'partial' | 'manual';

/** Page features a criterion depends on; with none detected anywhere it is not applicable. */
export type Dependency = 'media' | 'audio' | 'forms' | 'auth' | 'live-media';

export interface WcagCriterion {
  id: string;
  name: string;
  level: WcagLevel;
  since: WcagVersion;
  /** Version that removed it (4.1.1 Parsing is obsolete in 2.2). */
  removedIn?: WcagVersion;
  principle: 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
  automation: Automation;
  /** Automated checks in this tool that produce evidence for the criterion. */
  checks: string[];
  dependsOn?: Dependency;
  howToTest: string;
}

const P = 'Perceivable' as const;
const O = 'Operable' as const;
const U = 'Understandable' as const;
const R = 'Robust' as const;

export const WCAG_CRITERIA: WcagCriterion[] = [
  // 1.1 Text alternatives
  { id: '1.1.1', name: 'Non-text Content', level: 'A', since: '2.0', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Check that every meaningful image, icon and control has a text alternative that says what it means, and that decorative images use alt="". Automated checks only see whether an alternative exists, not whether it is right.' },

  // 1.2 Time-based media
  { id: '1.2.1', name: 'Audio-only and Video-only (Prerecorded)', level: 'A', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'For each audio-only or silent video file, check that a transcript or equivalent alternative is provided nearby.' },
  { id: '1.2.2', name: 'Captions (Prerecorded)', level: 'A', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Play each prerecorded video with sound and confirm accurate, synchronized captions are available.' },
  { id: '1.2.3', name: 'Audio Description or Media Alternative (Prerecorded)', level: 'A', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Confirm each prerecorded video has audio description or a full text alternative covering visual-only information.' },
  { id: '1.2.4', name: 'Captions (Live)', level: 'AA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'live-media',
    howToTest: 'For live audio or video streams, confirm real-time captions are provided.' },
  { id: '1.2.5', name: 'Audio Description (Prerecorded)', level: 'AA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Confirm prerecorded video with meaningful visuals has an audio-described version.' },
  { id: '1.2.6', name: 'Sign Language (Prerecorded)', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Confirm sign language interpretation is provided for prerecorded audio in video.' },
  { id: '1.2.7', name: 'Extended Audio Description (Prerecorded)', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Where pauses are too short for audio description, confirm an extended description pauses the video.' },
  { id: '1.2.8', name: 'Media Alternative (Prerecorded)', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'media',
    howToTest: 'Confirm a full text alternative is available for every prerecorded synchronized media and video-only file.' },
  { id: '1.2.9', name: 'Audio-only (Live)', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'live-media',
    howToTest: 'Confirm live audio-only content has a real-time text alternative.' },

  // 1.3 Adaptable
  { id: '1.3.1', name: 'Info and Relationships', level: 'A', since: '2.0', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Check that headings, lists, tables, form labels and groups are marked up so their structure is available to assistive technology, not just visible.' },
  { id: '1.3.2', name: 'Meaningful Sequence', level: 'A', since: '2.0', principle: P, automation: 'partial', checks: ['reading-order'],
    howToTest: 'Read the page with a screen reader (or with styles off) and confirm the reading order keeps the meaning of the visual order.' },
  { id: '1.3.3', name: 'Sensory Characteristics', level: 'A', since: '2.0', principle: P, automation: 'manual', checks: [],
    howToTest: 'Look for instructions that rely only on shape, size, position, colour or sound ("click the round button on the right").' },
  { id: '1.3.4', name: 'Orientation', level: 'AA', since: '2.1', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Rotate a phone or tablet and confirm content is not locked to portrait or landscape.' },
  { id: '1.3.5', name: 'Identify Input Purpose', level: 'AA', since: '2.1', principle: P, automation: 'partial', checks: ['axe', 'autocomplete'], dependsOn: 'forms',
    howToTest: 'Fields that collect the user\'s own details (name, email, phone, address, birthday, username, password) need a matching autocomplete value. autocomplete="off" is valid HTML but fails this criterion.' },
  { id: '1.3.6', name: 'Identify Purpose', level: 'AAA', since: '2.1', principle: P, automation: 'manual', checks: [],
    howToTest: 'Confirm the purpose of icons, regions and controls is programmatically determinable (landmarks, standard roles, personalization semantics).' },

  // 1.4 Distinguishable
  { id: '1.4.1', name: 'Use of Color', level: 'A', since: '2.0', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm colour is never the only way to convey information: links in text, required fields, errors and charts need a second cue.' },
  { id: '1.4.2', name: 'Audio Control', level: 'A', since: '2.0', principle: P, automation: 'partial', checks: ['axe', 'inventory'], dependsOn: 'audio',
    howToTest: 'If audio plays automatically for more than 3 seconds, confirm it can be paused, stopped or muted independently.' },
  { id: '1.4.3', name: 'Contrast (Minimum)', level: 'AA', since: '2.0', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Check text over images, gradients, hover and selected states, which automated checks cannot measure. Normal text needs 4.5:1, large text 3:1.' },
  { id: '1.4.4', name: 'Resize Text', level: 'AA', since: '2.0', principle: P, automation: 'partial', checks: ['axe', 'reflow'],
    howToTest: 'Zoom the browser to 200% and confirm no text or function is cut off, overlapped or lost.' },
  { id: '1.4.5', name: 'Images of Text', level: 'AA', since: '2.0', principle: P, automation: 'manual', checks: [],
    howToTest: 'Look for text rendered inside images (banners, buttons, headings) where real text could be used.' },
  { id: '1.4.6', name: 'Contrast (Enhanced)', level: 'AAA', since: '2.0', principle: P, automation: 'partial', checks: ['axe'],
    howToTest: 'Normal text needs 7:1 and large text 4.5:1. Check text on images and gradients by hand.' },
  { id: '1.4.7', name: 'Low or No Background Audio', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: ['inventory'], dependsOn: 'audio',
    howToTest: 'For recorded speech, confirm background sounds are absent, can be turned off or are 20 dB quieter.' },
  { id: '1.4.8', name: 'Visual Presentation', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: [],
    howToTest: 'Check blocks of text: user-selectable colours, width up to 80 characters, not justified, 1.5 line spacing, resizable to 200% without horizontal scrolling.' },
  { id: '1.4.9', name: 'Images of Text (No Exception)', level: 'AAA', since: '2.0', principle: P, automation: 'manual', checks: [],
    howToTest: 'Confirm images of text are only decoration or essential (logos).' },
  { id: '1.4.10', name: 'Reflow', level: 'AA', since: '2.1', principle: P, automation: 'partial', checks: ['reflow'],
    howToTest: 'At 320 CSS px wide (400% zoom on a 1280 px screen) confirm content reads without horizontal scrolling, except data tables, maps and diagrams.' },
  { id: '1.4.11', name: 'Non-text Contrast', level: 'AA', since: '2.1', principle: P, automation: 'partial', checks: ['field-contrast'],
    howToTest: 'Form field borders, focus indicators, icons and chart parts need 3:1 against adjacent colours. Field borders are the most common miss.' },
  { id: '1.4.12', name: 'Text Spacing', level: 'AA', since: '2.1', principle: P, automation: 'partial', checks: ['text-spacing'],
    howToTest: 'Apply line height 1.5, paragraph spacing 2em, letter spacing 0.12em and word spacing 0.16em (a bookmarklet works) and confirm nothing is cut off or overlaps.' },
  { id: '1.4.13', name: 'Content on Hover or Focus', level: 'AA', since: '2.1', principle: P, automation: 'manual', checks: [],
    howToTest: 'For tooltips and menus that appear on hover or focus: Escape dismisses them, the pointer can move onto them, and they stay until dismissed.' },

  // 2.1 Keyboard accessible
  { id: '2.1.1', name: 'Keyboard', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe', 'keyboard'],
    howToTest: 'Using only Tab, Shift+Tab, Enter, Space, Escape and arrow keys, operate every link, button, menu, dialog, tab and custom widget.' },
  { id: '2.1.2', name: 'No Keyboard Trap', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['keyboard'],
    howToTest: 'Tab into every widget, dialog and embedded frame and confirm you can always Tab or Escape back out.' },
  { id: '2.1.3', name: 'Keyboard (No Exception)', level: 'AAA', since: '2.0', principle: O, automation: 'partial', checks: ['keyboard'],
    howToTest: 'Confirm all functionality works by keyboard with no exceptions, including drawing or path-dependent input.' },
  { id: '2.1.4', name: 'Character Key Shortcuts', level: 'A', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'If single-letter shortcuts exist, confirm they can be turned off, remapped, or only work when the component has focus.' },

  // 2.2 Enough time
  { id: '2.2.1', name: 'Timing Adjustable', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Find every time limit (session timeouts, timed forms, auto-advancing content) and confirm users are warned and can extend it, or it is at least 20 hours.' },
  { id: '2.2.2', name: 'Pause, Stop, Hide', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe', 'inventory'],
    howToTest: 'Carousels, animations, tickers and auto-updating content lasting over 5 seconds need a pause, stop or hide control.' },
  { id: '2.2.3', name: 'No Timing', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm timing is not an essential part of any activity, except real-time events.' },
  { id: '2.2.4', name: 'Interruptions', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm interruptions (alerts, updates) can be postponed or suppressed, except emergencies.' },
  { id: '2.2.5', name: 'Re-authenticating', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: [], dependsOn: 'auth',
    howToTest: 'When a session expires, confirm the user can sign back in and continue without losing data.' },
  { id: '2.2.6', name: 'Timeouts', level: 'AAA', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm users are told about inactivity timeouts that could lose data, unless data is kept for 20 hours.' },

  // 2.3 Seizures
  { id: '2.3.1', name: 'Three Flashes or Below Threshold', level: 'A', since: '2.0', principle: O, automation: 'manual', checks: ['inventory'],
    howToTest: 'Confirm nothing flashes more than three times in any one second, including video and animation.' },
  { id: '2.3.2', name: 'Three Flashes', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: ['inventory'],
    howToTest: 'Confirm nothing flashes more than three times in any one second, regardless of size or colour.' },
  { id: '2.3.3', name: 'Animation from Interactions', level: 'AAA', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Turn on the operating system "reduce motion" setting and confirm motion triggered by interaction can be disabled.' },

  // 2.4 Navigable
  { id: '2.4.1', name: 'Bypass Blocks', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe', 'keyboard'],
    howToTest: 'Confirm a skip link is the first Tab stop, becomes visible on focus and moves focus to the main content, or that landmarks and headings let users jump past repeated blocks.' },
  { id: '2.4.2', name: 'Page Titled', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe', 'site'],
    howToTest: 'Confirm every page, including error and confirmation pages, has a unique title that describes its purpose.' },
  { id: '2.4.3', name: 'Focus Order', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe', 'keyboard'],
    howToTest: 'Tab through each page and confirm focus moves in a logical order, moves into dialogs when they open and returns when they close.' },
  { id: '2.4.4', name: 'Link Purpose (In Context)', level: 'A', since: '2.0', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm every link\'s purpose is clear from its text or context. Repeated "Read more" links need the item name.' },
  { id: '2.4.5', name: 'Multiple Ways', level: 'AA', since: '2.0', principle: O, automation: 'partial', checks: ['site'],
    howToTest: 'Confirm at least two ways to find each page: navigation menu, search, site map or related links.' },
  { id: '2.4.6', name: 'Headings and Labels', level: 'AA', since: '2.0', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm headings and form labels describe their topic or purpose.' },
  { id: '2.4.7', name: 'Focus Visible', level: 'AA', since: '2.0', principle: O, automation: 'partial', checks: ['keyboard'],
    howToTest: 'Tab through the page and confirm every focused element shows a visible indicator.' },
  { id: '2.4.8', name: 'Location', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm users can tell where they are in the site (breadcrumbs, current-page markers, site map).' },
  { id: '2.4.9', name: 'Link Purpose (Link Only)', level: 'AAA', since: '2.0', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm every link\'s purpose is clear from its text alone.' },
  { id: '2.4.10', name: 'Section Headings', level: 'AAA', since: '2.0', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm content is organized with headings for each section.' },
  { id: '2.4.11', name: 'Focus Not Obscured (Minimum)', level: 'AA', since: '2.2', principle: O, automation: 'partial', checks: ['keyboard'],
    howToTest: 'With sticky headers, cookie banners and chat widgets visible, Tab through the page and confirm the focused element is never completely hidden.' },
  { id: '2.4.12', name: 'Focus Not Obscured (Enhanced)', level: 'AAA', since: '2.2', principle: O, automation: 'partial', checks: ['keyboard'],
    howToTest: 'Confirm no part of the focused element is hidden by author-created content.' },
  { id: '2.4.13', name: 'Focus Appearance', level: 'AAA', since: '2.2', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm the focus indicator is at least as large as a 2 CSS px perimeter and has 3:1 contrast between focused and unfocused states.' },

  // 2.5 Input modalities
  { id: '2.5.1', name: 'Pointer Gestures', level: 'A', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm anything that needs a multipoint or path-based gesture (pinch, swipe) also works with a single tap or click.' },
  { id: '2.5.2', name: 'Pointer Cancellation', level: 'A', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm actions fire on pointer up (not down), or can be aborted by moving away before release.' },
  { id: '2.5.3', name: 'Label in Name', level: 'A', since: '2.1', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm the accessible name of each control contains its visible label text, so voice users can say what they see.' },
  { id: '2.5.4', name: 'Motion Actuation', level: 'A', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'If shaking or tilting the device triggers anything, confirm a regular control does the same and motion can be disabled.' },
  { id: '2.5.5', name: 'Target Size (Enhanced)', level: 'AAA', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm pointer targets are at least 44 by 44 CSS px, except inline links.' },
  { id: '2.5.6', name: 'Concurrent Input Mechanisms', level: 'AAA', since: '2.1', principle: O, automation: 'manual', checks: [],
    howToTest: 'Confirm the site does not block switching between touch, mouse, keyboard and stylus.' },
  { id: '2.5.7', name: 'Dragging Movements', level: 'AA', since: '2.2', principle: O, automation: 'manual', checks: [],
    howToTest: 'For sliders, sortable lists and maps, confirm every drag action has a single-pointer alternative (buttons, tap to place).' },
  { id: '2.5.8', name: 'Target Size (Minimum)', level: 'AA', since: '2.2', principle: O, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm pointer targets are at least 24 by 24 CSS px or have enough spacing, except inline links in text.' },

  // 3.1 Readable
  { id: '3.1.1', name: 'Language of Page', level: 'A', since: '2.0', principle: U, automation: 'auto', checks: ['axe'],
    howToTest: 'Confirm the html element has a valid lang attribute matching the page\'s main language, error pages included.' },
  { id: '3.1.2', name: 'Language of Parts', level: 'AA', since: '2.0', principle: U, automation: 'partial', checks: ['axe'],
    howToTest: 'Confirm passages in another language carry their own lang attribute.' },
  { id: '3.1.3', name: 'Unusual Words', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Confirm jargon and idioms are defined (glossary, inline definition).' },
  { id: '3.1.4', name: 'Abbreviations', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Confirm the expanded form of abbreviations is available.' },
  { id: '3.1.5', name: 'Reading Level', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Where text needs more than lower secondary reading ability, confirm a simpler summary or illustration is offered.' },
  { id: '3.1.6', name: 'Pronunciation', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Where meaning depends on pronunciation, confirm it is provided.' },

  // 3.2 Predictable
  { id: '3.2.1', name: 'On Focus', level: 'A', since: '2.0', principle: U, automation: 'partial', checks: ['keyboard'],
    howToTest: 'Tab to every control and confirm focusing alone never opens a new page, window or dialog, or submits a form.' },
  { id: '3.2.2', name: 'On Input', level: 'A', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'Change every select, checkbox and radio and confirm it does not change context (navigate, submit) without warning.' },
  { id: '3.2.3', name: 'Consistent Navigation', level: 'AA', since: '2.0', principle: U, automation: 'partial', checks: ['site'],
    howToTest: 'Confirm navigation repeated across pages appears in the same relative order.' },
  { id: '3.2.4', name: 'Consistent Identification', level: 'AA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Confirm components with the same function (search, print, help icons) are labelled the same way on every page.' },
  { id: '3.2.5', name: 'Change on Request', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [],
    howToTest: 'Confirm changes of context happen only when the user asks, or can be turned off.' },
  { id: '3.2.6', name: 'Consistent Help', level: 'A', since: '2.2', principle: U, automation: 'partial', checks: ['site'],
    howToTest: 'If help (contact details, chat, FAQ link) is repeated across pages, confirm it is in the same relative place each time.' },

  // 3.3 Input assistance
  { id: '3.3.1', name: 'Error Identification', level: 'A', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'Submit each form empty and with wrong values. Confirm each error is described in text, tied to its field (aria-describedby, aria-invalid) and announced.' },
  { id: '3.3.2', name: 'Labels or Instructions', level: 'A', since: '2.0', principle: U, automation: 'partial', checks: ['axe'], dependsOn: 'forms',
    howToTest: 'Confirm every input has a visible label and format hints (dates, phone numbers, password rules).' },
  { id: '3.3.3', name: 'Error Suggestion', level: 'AA', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'Confirm error messages say how to fix the problem when that is known.' },
  { id: '3.3.4', name: 'Error Prevention (Legal, Financial, Data)', level: 'AA', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'For legal, financial or data-changing submissions, confirm users can review, correct or reverse before final submission.' },
  { id: '3.3.5', name: 'Help', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'Confirm context-sensitive help is available for form fields.' },
  { id: '3.3.6', name: 'Error Prevention (All)', level: 'AAA', since: '2.0', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'Confirm every submission can be reviewed, corrected or reversed.' },
  { id: '3.3.7', name: 'Redundant Entry', level: 'A', since: '2.2', principle: U, automation: 'manual', checks: [], dependsOn: 'forms',
    howToTest: 'In multi-step processes, confirm information already entered is filled in or selectable, and kept after errors.' },
  { id: '3.3.8', name: 'Accessible Authentication (Minimum)', level: 'AA', since: '2.2', principle: U, automation: 'partial', checks: ['autocomplete'], dependsOn: 'auth',
    howToTest: 'Confirm sign-in does not need a cognitive test (remembering, transcribing, solving) unless paste and password managers work or an alternative exists.' },
  { id: '3.3.9', name: 'Accessible Authentication (Enhanced)', level: 'AAA', since: '2.2', principle: U, automation: 'manual', checks: [], dependsOn: 'auth',
    howToTest: 'Confirm sign-in needs no cognitive test at all, including object or image recognition.' },

  // 4.1 Compatible
  { id: '4.1.1', name: 'Parsing', level: 'A', since: '2.0', removedIn: '2.2', principle: R, automation: 'auto', checks: [],
    howToTest: 'Obsolete: the W3C errata for 2.0 and 2.1 treat this criterion as always satisfied for HTML and XML content.' },
  { id: '4.1.2', name: 'Name, Role, Value', level: 'A', since: '2.0', principle: R, automation: 'partial', checks: ['axe'],
    howToTest: 'With a screen reader, confirm custom controls announce their name, role and state (expanded, selected, checked, invalid) and update when it changes.' },
  { id: '4.1.3', name: 'Status Messages', level: 'AA', since: '2.1', principle: R, automation: 'manual', checks: [],
    howToTest: 'Trigger status messages (search results count, "saved", errors) and confirm a screen reader announces them without moving focus.' },
];

const CRITERIA_BY_ID = new Map(WCAG_CRITERIA.map(c => [c.id, c]));

export function getCriterion(id: string): WcagCriterion | undefined {
  return CRITERIA_BY_ID.get(id);
}

/** Convert an axe tag such as `wcag1410` into `1.4.10`. Returns null for non-criterion tags. */
export function criterionFromTag(tag: string): string | null {
  const match = /^wcag(\d)(\d)(\d{1,2})$/.exec(tag);
  if (!match) return null;
  const id = `${match[1]}.${match[2]}.${match[3]}`;
  return CRITERIA_BY_ID.has(id) ? id : null;
}

/** Convert a criterion id such as `1.4.10` into the axe-style tag `wcag1410`. */
export function tagFromCriterion(id: string): string {
  return `wcag${id.replace(/\./g, '')}`;
}
