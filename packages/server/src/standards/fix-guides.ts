/**
 * Plain-language fix guidance for every rule a scan can report: axe-core rules
 * with a WCAG tag and AccessPulse's own `ap-` rules. The web app, the HTML and
 * PDF reports and the Markdown fix report all read this file, so it must not
 * import anything.
 */
export interface FixGuide {
  /** What is wrong, in one short sentence. */
  problem: string;
  /** What to change. */
  solution: string;
  before: string;
  after: string;
}

export const FIX_GUIDES: Record<string, FixGuide> = {
  // ---- Text alternatives ----
  'image-alt': {
    problem: 'Image has no text alternative',
    solution: 'Add an alt attribute that says what the image tells the reader. Use alt="" if the image is only decoration.',
    before: '<img src="team.jpg">',
    after: '<img src="team.jpg" alt="Our team at the 2026 conference">',
  },
  'input-image-alt': {
    problem: 'Image button has no text alternative',
    solution: 'Add an alt attribute that names the action, not the picture.',
    before: '<input type="image" src="go.png">',
    after: '<input type="image" src="go.png" alt="Search">',
  },
  'area-alt': {
    problem: 'Clickable area in an image map has no name',
    solution: 'Add an alt attribute that says where the area leads.',
    before: '<area shape="rect" coords="0,0,80,80" href="/north">',
    after: '<area shape="rect" coords="0,0,80,80" href="/north" alt="North district">',
  },
  'svg-img-alt': {
    problem: 'SVG image has no text alternative',
    solution: 'Add a <title> inside the SVG or an aria-label. If it is decoration, use aria-hidden="true" instead of role="img".',
    before: '<svg role="img">…</svg>',
    after: '<svg role="img" aria-label="Sales by month">…</svg>',
  },
  'role-img-alt': {
    problem: 'Element marked as an image has no text alternative',
    solution: 'Add an aria-label that says what it shows.',
    before: '<div role="img" class="chart"></div>',
    after: '<div role="img" class="chart" aria-label="Sales by month"></div>',
  },
  'object-alt': {
    problem: 'Embedded object has no text alternative',
    solution: 'Add an aria-label or title that says what the object is.',
    before: '<object data="map.svg"></object>',
    after: '<object data="map.svg" aria-label="Office location map"></object>',
  },
  'aria-meter-name': {
    problem: 'Meter has no name',
    solution: 'Add an aria-label or aria-labelledby that says what is being measured.',
    before: '<div role="meter" aria-valuenow="60"></div>',
    after: '<div role="meter" aria-valuenow="60" aria-label="Storage used"></div>',
  },
  'aria-progressbar-name': {
    problem: 'Progress bar has no name',
    solution: 'Add an aria-label or aria-labelledby that says what is loading.',
    before: '<div role="progressbar" aria-valuenow="40"></div>',
    after: '<div role="progressbar" aria-valuenow="40" aria-label="Upload"></div>',
  },

  // ---- Media ----
  'video-caption': {
    problem: 'Video has no captions',
    solution: 'Add a captions track with the speech and important sounds.',
    before: '<video src="intro.mp4" controls></video>',
    after: '<video src="intro.mp4" controls>\n  <track kind="captions" src="intro.vtt" srclang="en" label="English">\n</video>',
  },
  'audio-caption': {
    problem: 'Audio has no transcript or captions',
    solution: 'Add a transcript next to the player.',
    before: '<audio src="talk.mp3" controls></audio>',
    after: '<audio src="talk.mp3" controls></audio>\n<a href="/talk-transcript">Read the transcript</a>',
  },
  'no-autoplay-audio': {
    problem: 'Sound starts on its own',
    solution: 'Do not play sound automatically, or give a visible way to stop it.',
    before: '<video src="ad.mp4" autoplay></video>',
    after: '<video src="ad.mp4" controls></video>',
  },
  blink: {
    problem: 'Blinking text cannot be stopped',
    solution: 'Remove the <blink> element. Use plain text with normal emphasis.',
    before: '<blink>Sale!</blink>',
    after: '<strong>Sale!</strong>',
  },
  marquee: {
    problem: 'Moving text cannot be stopped',
    solution: 'Remove the <marquee> element and show the text without movement.',
    before: '<marquee>Office closed Friday</marquee>',
    after: '<p>Office closed Friday</p>',
  },

  // ---- Names for controls ----
  'link-name': {
    problem: 'Link has no name',
    solution: 'Put text inside the link, or add an aria-label that says where it leads.',
    before: '<a href="/profile"><svg>…</svg></a>',
    after: '<a href="/profile" aria-label="Your profile"><svg aria-hidden="true">…</svg></a>',
  },
  'button-name': {
    problem: 'Button has no name',
    solution: 'Put text inside the button, or add an aria-label that says what it does.',
    before: '<button><svg>…</svg></button>',
    after: '<button aria-label="Search"><svg aria-hidden="true">…</svg></button>',
  },
  'input-button-name': {
    problem: 'Button has no text',
    solution: 'Add a value attribute with the button text.',
    before: '<input type="button">',
    after: '<input type="button" value="Add to list">',
  },
  'summary-name': {
    problem: 'Expandable section has no name',
    solution: 'Put text inside <summary> that says what opens.',
    before: '<details><summary></summary>…</details>',
    after: '<details><summary>Shipping details</summary>…</details>',
  },
  label: {
    problem: 'Form field has no label',
    solution: 'Add a <label> whose for attribute matches the id of the field. A placeholder is not a label.',
    before: '<input type="email" placeholder="Email">',
    after: '<label for="email">Email</label>\n<input type="email" id="email">',
  },
  'select-name': {
    problem: 'Dropdown has no label',
    solution: 'Add a <label> whose for attribute matches the id of the dropdown, or an aria-label.',
    before: '<select name="country">…</select>',
    after: '<label for="country">Country</label>\n<select id="country" name="country">…</select>',
  },
  'form-field-multiple-labels': {
    problem: 'Form field has more than one label',
    solution: 'Keep one <label> per field. Move extra text into a hint linked with aria-describedby.',
    before: '<label for="zip">ZIP</label>\n<label for="zip">5 digits</label>\n<input id="zip">',
    after: '<label for="zip">ZIP</label>\n<input id="zip" aria-describedby="zip-hint">\n<span id="zip-hint">5 digits</span>',
  },
  'label-content-name-mismatch': {
    problem: 'The name in the code differs from the text on screen',
    solution: 'Start the aria-label with the visible text, or remove the aria-label. People using voice control say what they see.',
    before: '<button aria-label="Submit form">Send</button>',
    after: '<button>Send</button>',
  },
  'frame-title': {
    problem: 'Embedded frame has no title',
    solution: 'Add a title attribute that says what is inside.',
    before: '<iframe src="/map"></iframe>',
    after: '<iframe src="/map" title="Office location map"></iframe>',
  },
  'frame-title-unique': {
    problem: 'Several frames have the same title',
    solution: 'Give each frame its own title.',
    before: '<iframe title="Video" src="/a"></iframe>\n<iframe title="Video" src="/b"></iframe>',
    after: '<iframe title="Product tour" src="/a"></iframe>\n<iframe title="Customer story" src="/b"></iframe>',
  },
  'aria-command-name': {
    problem: 'Custom button, link or menu item has no name',
    solution: 'Put text inside it, or add an aria-label.',
    before: '<div role="button" tabindex="0"></div>',
    after: '<button type="button">Open menu</button>',
  },
  'aria-input-field-name': {
    problem: 'Custom form field has no name',
    solution: 'Add an aria-label or aria-labelledby.',
    before: '<div role="combobox"></div>',
    after: '<div role="combobox" aria-label="City"></div>',
  },
  'aria-toggle-field-name': {
    problem: 'Custom checkbox, radio or switch has no name',
    solution: 'Add visible text, an aria-label or aria-labelledby.',
    before: '<button role="switch" aria-checked="false"></button>',
    after: '<button role="switch" aria-checked="false" aria-label="Dark mode"></button>',
  },
  'aria-tooltip-name': {
    problem: 'Tooltip is empty',
    solution: 'Put text inside the tooltip.',
    before: '<div role="tooltip"></div>',
    after: '<div role="tooltip">Password needs 12 characters</div>',
  },
  'aria-tab-name': {
    problem: 'Tab has no name',
    solution: 'Put text inside the tab, or add an aria-label.',
    before: '<button role="tab"></button>',
    after: '<button role="tab">Reviews</button>',
  },
  'identical-links-same-purpose': {
    problem: 'Links with the same text lead to different places',
    solution: 'Make each link text say where it goes.',
    before: '<a href="/a">Read more</a> <a href="/b">Read more</a>',
    after: '<a href="/a">Read about fees</a> <a href="/b">Read about dates</a>',
  },

  // ---- Colour ----
  'color-contrast': {
    problem: 'Text is too faint against its background',
    solution: 'Make the text darker or the background lighter until the contrast is at least 4.5:1, or 3:1 for large text.',
    before: '<p style="color: #999; background: #fff">Hard to read</p>',
    after: '<p style="color: #595959; background: #fff">Easy to read</p>',
  },
  'color-contrast-enhanced': {
    problem: 'Text contrast is below the AAA level',
    solution: 'Raise the contrast to at least 7:1, or 4.5:1 for large text.',
    before: '<p style="color: #767676; background: #fff">Text</p>',
    after: '<p style="color: #595959; background: #fff">Text</p>',
  },
  'link-in-text-block': {
    problem: 'Link inside text is marked only by colour',
    solution: 'Underline links that sit inside sentences.',
    before: 'p a { text-decoration: none; color: #06c; }',
    after: 'p a { text-decoration: underline; color: #06c; }',
  },

  // ---- Structure ----
  list: {
    problem: 'List contains something that is not a list item',
    solution: 'Put only <li> directly inside <ul> and <ol>. Move other content into an <li>.',
    before: '<ul>\n  <div>First</div>\n</ul>',
    after: '<ul>\n  <li>First</li>\n</ul>',
  },
  listitem: {
    problem: 'List item is outside a list',
    solution: 'Put the <li> inside a <ul> or <ol>.',
    before: '<div><li>First</li></div>',
    after: '<ul><li>First</li></ul>',
  },
  'definition-list': {
    problem: 'Description list has the wrong content',
    solution: 'Put only <dt> and <dd> pairs inside <dl> (a <div> may wrap each pair).',
    before: '<dl><span>Phone</span></dl>',
    after: '<dl><dt>Phone</dt><dd>555 0100</dd></dl>',
  },
  dlitem: {
    problem: 'Description item is outside a description list',
    solution: 'Put <dt> and <dd> inside a <dl>.',
    before: '<dt>Phone</dt><dd>555 0100</dd>',
    after: '<dl><dt>Phone</dt><dd>555 0100</dd></dl>',
  },
  'p-as-heading': {
    problem: 'Paragraph is styled to look like a heading',
    solution: 'Use a real heading element at the right level.',
    before: '<p><strong>Opening hours</strong></p>',
    after: '<h2>Opening hours</h2>',
  },
  'td-headers-attr': {
    problem: 'Table cell points to a header that does not exist',
    solution: 'Make each id in the headers attribute match a <th> in the same table.',
    before: '<th id="price">Price</th> … <td headers="cost">$10</td>',
    after: '<th id="price">Price</th> … <td headers="price">$10</td>',
  },
  'th-has-data-cells': {
    problem: 'Table header does not belong to any cell',
    solution: 'Use <th> only for headers of real data cells, with scope="col" or scope="row".',
    before: '<tr><th>Price</th></tr>',
    after: '<tr><th scope="col">Price</th></tr>\n<tr><td>$10</td></tr>',
  },
  'td-has-header': {
    problem: 'Data cell in a large table has no header',
    solution: 'Mark the first row or column with <th> and a scope.',
    before: '<tr><td>Name</td><td>Price</td></tr>',
    after: '<tr><th scope="col">Name</th><th scope="col">Price</th></tr>',
  },
  'table-fake-caption': {
    problem: 'Table title is written in a cell',
    solution: 'Use a <caption> for the table title.',
    before: '<table><tr><td colspan="3">Fees</td></tr>…</table>',
    after: '<table><caption>Fees</caption>…</table>',
  },

  // ---- Page ----
  'document-title': {
    problem: 'Page has no title',
    solution: 'Add a <title> in the <head> that names the page and the site.',
    before: '<head></head>',
    after: '<head><title>Contact us | City of Example</title></head>',
  },
  'html-has-lang': {
    problem: 'Page does not say which language it is in',
    solution: 'Add a lang attribute to <html>. Screen readers use it to pick the right voice.',
    before: '<html>',
    after: '<html lang="en">',
  },
  'html-lang-valid': {
    problem: 'Page language code is not valid',
    solution: 'Use a real language code, such as en, es or tr.',
    before: '<html lang="english">',
    after: '<html lang="en">',
  },
  'html-xml-lang-mismatch': {
    problem: 'The two language attributes disagree',
    solution: 'Give lang and xml:lang the same value, or keep only lang.',
    before: '<html lang="en" xml:lang="fr">',
    after: '<html lang="en">',
  },
  'valid-lang': {
    problem: 'Language code on part of the page is not valid',
    solution: 'Use a real language code, such as en, es or tr.',
    before: '<p lang="spanish">Hola</p>',
    after: '<p lang="es">Hola</p>',
  },
  bypass: {
    problem: 'There is no way to skip the menu',
    solution: 'Add a "Skip to main content" link as the first thing on the page, and wrap the content in <main>.',
    before: '<body>\n  <nav>…</nav>\n  <div>…</div>',
    after: '<body>\n  <a href="#main">Skip to main content</a>\n  <nav>…</nav>\n  <main id="main">…</main>',
  },
  'meta-viewport': {
    problem: 'Page blocks zooming',
    solution: 'Remove user-scalable=no and maximum-scale from the viewport tag.',
    before: '<meta name="viewport" content="width=device-width, user-scalable=no">',
    after: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  },
  'meta-refresh': {
    problem: 'Page reloads or redirects on its own',
    solution: 'Remove the refresh tag. Redirect on the server, or let people reload when they are ready.',
    before: '<meta http-equiv="refresh" content="30">',
    after: '<!-- no automatic refresh -->',
  },
  'meta-refresh-no-exceptions': {
    problem: 'Page reloads or redirects on its own',
    solution: 'Remove the refresh tag. Redirect on the server, or let people reload when they are ready.',
    before: '<meta http-equiv="refresh" content="30">',
    after: '<!-- no automatic refresh -->',
  },
  'css-orientation-lock': {
    problem: 'Page only works in one screen orientation',
    solution: 'Remove the CSS that rotates or hides the page in portrait or landscape.',
    before: '@media (orientation: portrait) { html { transform: rotate(90deg); } }',
    after: '/* let the layout adapt to both orientations */',
  },
  'avoid-inline-spacing': {
    problem: 'Text spacing is locked with !important',
    solution: 'Remove !important from inline line-height, letter-spacing and word-spacing.',
    before: '<p style="line-height: 1 !important">Text</p>',
    after: '<p style="line-height: 1.5">Text</p>',
  },

  // ---- Keyboard ----
  'scrollable-region-focusable': {
    problem: 'Scrolling area cannot be reached with the keyboard',
    solution: 'Add tabindex="0", a role and a name to the area that scrolls.',
    before: '<div style="overflow: auto">…</div>',
    after: '<div style="overflow: auto" tabindex="0" role="region" aria-label="Terms">…</div>',
  },
  'frame-focusable-content': {
    problem: 'Controls inside a frame cannot be reached with the keyboard',
    solution: 'Remove tabindex="-1" from the frame.',
    before: '<iframe src="/form" tabindex="-1"></iframe>',
    after: '<iframe src="/form" title="Contact form"></iframe>',
  },
  'server-side-image-map': {
    problem: 'Image map works only with a mouse',
    solution: 'Remove ismap and use normal links or a client-side <map>.',
    before: '<a href="/map"><img src="map.png" ismap></a>',
    after: '<img src="map.png" alt="District map">\n<ul><li><a href="/north">North</a></li></ul>',
  },
  'nested-interactive': {
    problem: 'One control sits inside another',
    solution: 'Take the inner link or button out of the outer one. Screen readers cannot reach it there.',
    before: '<button>Save <a href="/help">Help</a></button>',
    after: '<button>Save</button> <a href="/help">Help</a>',
  },
  'target-size': {
    problem: 'Button or link is too small to press reliably',
    solution: 'Make it at least 24 by 24 px, or leave more empty space around it.',
    before: '.icon { width: 16px; height: 16px; }',
    after: '.icon { min-width: 24px; min-height: 24px; }',
  },

  // ---- ARIA ----
  'aria-hidden-focus': {
    problem: 'Hidden element can still take keyboard focus',
    solution: 'Remove aria-hidden, or hide the element completely (hidden, display: none or inert).',
    before: '<div aria-hidden="true"><button>Close</button></div>',
    after: '<div hidden><button>Close</button></div>',
  },
  'aria-hidden-body': {
    problem: 'The whole page is hidden from screen readers',
    solution: 'Remove aria-hidden="true" from <body>.',
    before: '<body aria-hidden="true">',
    after: '<body>',
  },
  'aria-allowed-attr': {
    problem: 'ARIA attribute does not work on this element',
    solution: 'Remove the attribute, or use the element or role it belongs to.',
    before: '<a href="/x" aria-checked="true">Option</a>',
    after: '<input type="checkbox" checked aria-label="Option">',
  },
  'aria-prohibited-attr': {
    problem: 'ARIA attribute is not allowed here, so it is ignored',
    solution: 'Remove the attribute, or give the element a role that allows it. A plain <div> or <span> cannot have an aria-label.',
    before: '<div aria-label="Filters">…</div>',
    after: '<div role="group" aria-label="Filters">…</div>',
  },
  'aria-conditional-attr': {
    problem: 'ARIA attribute is used in a way its role does not support',
    solution: 'Use the attribute as its role defines it, or use the native HTML element.',
    before: '<input type="checkbox" aria-checked="true">',
    after: '<input type="checkbox" checked>',
  },
  'aria-required-attr': {
    problem: 'Custom control is missing a required ARIA attribute',
    solution: 'Add the attribute the role needs and keep it up to date, or use the native HTML element.',
    before: '<div role="checkbox" tabindex="0">News</div>',
    after: '<label><input type="checkbox"> News</label>',
  },
  'aria-required-children': {
    problem: 'Custom widget is missing the items it needs',
    solution: 'Put the matching items inside: a list needs listitem, a tablist needs tab, a menu needs menuitem.',
    before: '<div role="tablist"><div>Details</div></div>',
    after: '<div role="tablist"><button role="tab">Details</button></div>',
  },
  'aria-required-parent': {
    problem: 'Item is outside the widget it belongs to',
    solution: 'Put it inside the matching parent role.',
    before: '<button role="tab">Details</button>',
    after: '<div role="tablist"><button role="tab">Details</button></div>',
  },
  'aria-roles': {
    problem: 'Role does not exist',
    solution: 'Use a valid ARIA role, or remove the attribute.',
    before: '<div role="buton">Save</div>',
    after: '<button>Save</button>',
  },
  'aria-deprecated-role': {
    problem: 'Role is outdated',
    solution: 'Replace it with a current role or the native HTML element.',
    before: '<ul role="directory">…</ul>',
    after: '<ul>…</ul>',
  },
  'aria-roledescription': {
    problem: 'Custom role description is on an element with no role',
    solution: 'Remove aria-roledescription, or give the element a role first.',
    before: '<div aria-roledescription="slide">…</div>',
    after: '<div role="group" aria-roledescription="slide">…</div>',
  },
  'aria-valid-attr': {
    problem: 'ARIA attribute name is misspelled',
    solution: 'Correct the name.',
    before: '<input aria-labeledby="name">',
    after: '<input aria-labelledby="name">',
  },
  'aria-valid-attr-value': {
    problem: 'ARIA attribute has a value that does not work',
    solution: 'Use a value the attribute accepts. Ids must point to an element that exists on the page.',
    before: '<button aria-expanded="yes">Menu</button>',
    after: '<button aria-expanded="true">Menu</button>',
  },
  'aria-braille-equivalent': {
    problem: 'Braille text has no normal equivalent',
    solution: 'Add an aria-label or aria-roledescription next to the braille attribute.',
    before: '<button aria-braillelabel="****">★★★★</button>',
    after: '<button aria-label="4 stars" aria-braillelabel="****">★★★★</button>',
  },
  'duplicate-id-aria': {
    problem: 'Two elements share an id that a label points to',
    solution: 'Make the id unique, then point the label at the right one.',
    before: '<span id="hint">A</span> <span id="hint">B</span>\n<input aria-describedby="hint">',
    after: '<span id="hint-a">A</span> <span id="hint-b">B</span>\n<input aria-describedby="hint-b">',
  },
  'autocomplete-valid': {
    problem: 'The autocomplete value is not valid',
    solution: 'Use a standard value, such as name, email, tel or street-address.',
    before: '<input autocomplete="e-mail">',
    after: '<input autocomplete="email">',
  },

  // ---- AccessPulse browser checks ----
  'ap-focus-not-visible': {
    problem: 'Nothing shows where keyboard focus is',
    solution: 'Give links, buttons and fields a clear focus style. Do not remove the outline without a replacement.',
    before: 'a:focus { outline: none; }',
    after: 'a:focus-visible { outline: 3px solid #1a56db; outline-offset: 2px; }',
  },
  'ap-focus-obscured': {
    problem: 'Focused element is hidden behind something',
    solution: 'Keep sticky headers, banners and popups from covering the focused element. A popup should take focus when it opens and return it when it closes.',
    before: 'header { position: sticky; top: 0; height: 80px; }',
    after: 'header { position: sticky; top: 0; height: 80px; }\nhtml { scroll-padding-top: 96px; }',
  },
  'ap-focus-partly-obscured': {
    problem: 'Focused element is partly covered',
    solution: 'Leave room for sticky headers and banners with scroll-padding.',
    before: 'header { position: sticky; top: 0; height: 80px; }',
    after: 'header { position: sticky; top: 0; height: 80px; }\nhtml { scroll-padding-top: 96px; }',
  },
  'ap-keyboard-trap': {
    problem: 'Keyboard users get stuck here',
    solution: 'Let Tab and Shift+Tab leave the element, and let Escape close it if it is a popup.',
    before: "field.addEventListener('keydown', e => e.preventDefault());",
    after: "field.addEventListener('keydown', e => {\n  if (e.key === 'Tab' || e.key === 'Escape') return;\n  // handle other keys\n});",
  },
  'ap-not-keyboard-operable': {
    problem: 'Clickable element cannot be reached with the keyboard',
    solution: 'Use a real <button> or <a href>. They work with the keyboard without extra code.',
    before: '<div onclick="openMenu()">Menu</div>',
    after: '<button type="button" onclick="openMenu()">Menu</button>',
  },
  'ap-context-change-on-focus': {
    problem: 'Page changes as soon as an element gets focus',
    solution: 'Act when people press the control, not when they only move onto it.',
    before: '<a href="/next" onfocus="location = this.href">Next</a>',
    after: '<a href="/next">Next</a>',
  },
  'ap-reflow': {
    problem: 'Page scrolls sideways when zoomed in',
    solution: 'Replace fixed widths with flexible ones so the page fits a 320 px wide screen.',
    before: '.box { width: 600px; }',
    after: '.box { width: 100%; max-width: 600px; }',
  },
  'ap-text-spacing-clipped': {
    problem: 'Text is cut off when users add spacing',
    solution: 'Do not fix the height of boxes that hold text. Use min-height instead.',
    before: '.card { height: 60px; overflow: hidden; }',
    after: '.card { min-height: 60px; }',
  },
  'ap-autocomplete-missing': {
    problem: 'Browser cannot fill in this personal detail',
    solution: 'Add the matching autocomplete value, such as name, email, tel or street-address.',
    before: '<input type="email" name="email">',
    after: '<input type="email" name="email" autocomplete="email">',
  },
  'ap-field-border-contrast': {
    problem: 'Form field is hard to see',
    solution: 'Give the field a border with at least 3:1 contrast against the background.',
    before: 'input { border: 1px solid #ddd; }',
    after: 'input { border: 1px solid #767676; }',
  },
};

export function fixGuideFor(ruleId: string): FixGuide | null {
  return FIX_GUIDES[ruleId] ?? null;
}
