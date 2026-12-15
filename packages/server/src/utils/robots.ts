/** robots.txt rules for one crawler (RFC 9309). */

interface Rule {
  allow: boolean;
  pattern: string;
}

export interface RobotsRules {
  isAllowed(url: string): boolean;
}

export const ALLOW_ALL: RobotsRules = { isAllowed: () => true };

/** RFC 9309 asks crawlers to read at least 500 KiB; the rest is ignored. */
const MAX_LENGTH = 512 * 1024;

/** One spelling for characters that may or may not be percent-encoded. */
function canonical(path: string): string {
  return path
    .replace(/[^\x21-\x7e]+/gu, encodeURIComponent)
    .replace(/%[0-9a-f]{2}/gi, code => code.toUpperCase());
}

/**
 * Prefix match with `*` and a trailing `$`. Walks the text once per literal
 * instead of building a RegExp, which a hostile file could make backtrack.
 */
function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$');
  const literals = (anchored ? pattern.slice(0, -1) : pattern).split('*');
  const first = literals.shift() ?? '';
  if (!path.startsWith(first)) return false;
  if (literals.length === 0) return !anchored || path.length === first.length;

  let position = first.length;
  const last = literals.pop() ?? '';
  for (const literal of literals) {
    const found = path.indexOf(literal, position);
    if (found === -1) return false;
    position = found + literal.length;
  }
  return anchored
    ? path.length - last.length >= position && path.endsWith(last)
    : path.indexOf(last, position) !== -1;
}

export function parseRobots(text: string, crawler: string): RobotsRules {
  const groups = new Map<string, Rule[]>();
  let agents: string[] = [];
  let inRules = false;

  for (const line of text.slice(0, MAX_LENGTH).split(/\r\n|\r|\n/)) {
    const match = line.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!match) continue;
    const field = match[1].toLowerCase();
    const value = match[2];
    if (field === 'user-agent') {
      if (inRules) agents = [];
      inRules = false;
      const agent = value.toLowerCase();
      agents.push(agent);
      if (!groups.has(agent)) groups.set(agent, []);
    } else if (field === 'allow' || field === 'disallow') {
      inRules = true;
      if (!value) continue;
      for (const agent of agents) groups.get(agent)?.push({ allow: field === 'allow', pattern: canonical(value) });
    }
  }

  const rules = groups.get(crawler.toLowerCase()) ?? groups.get('*') ?? [];
  return {
    isAllowed(url) {
      const { pathname, search } = new URL(url);
      const path = canonical(pathname + search);
      let best: Rule | null = null;
      for (const rule of rules) {
        if (!matches(rule.pattern, path)) continue;
        const longer = !best || rule.pattern.length > best.pattern.length;
        if (longer || (rule.pattern.length === best?.pattern.length && rule.allow)) best = rule;
      }
      return best?.allow ?? true;
    },
  };
}
