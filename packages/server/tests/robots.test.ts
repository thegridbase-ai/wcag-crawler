import { describe, expect, it } from 'vitest';
import { parseRobots } from '../src/utils/robots.js';

const allowed = (robots: string, path: string) => parseRobots(robots, 'A11yCrawler').isAllowed(`https://example.com${path}`);

describe('parseRobots', () => {
  it('blocks disallowed paths and their children, and allows the rest', () => {
    const robots = 'User-agent: *\n\nDisallow: /private\nDisallow: /Home/New-page/*\n';
    expect(allowed(robots, '/private')).toBe(false);
    expect(allowed(robots, '/private/a')).toBe(false);
    expect(allowed(robots, '/Home/New-page/x')).toBe(false);
    expect(allowed(robots, '/Home')).toBe(true);
  });

  it('lets the longest matching rule win, and Allow win a tie', () => {
    expect(allowed('User-agent: *\nDisallow: /docs\nAllow: /docs/public', '/docs/public/a')).toBe(true);
    expect(allowed('User-agent: *\nDisallow: /docs\nAllow: /docs/public', '/docs/internal')).toBe(false);
    expect(allowed('User-agent: *\nDisallow: /a\nAllow: /a', '/a')).toBe(true);
  });

  it('supports * and $', () => {
    const robots = 'User-agent: *\nDisallow: /*?print=\nDisallow: /*.action$';
    expect(allowed(robots, '/page?print=1')).toBe(false);
    expect(allowed(robots, '/faq.action')).toBe(false);
    expect(allowed(robots, '/faq.action?id=1')).toBe(true);
  });

  it('uses the group for this crawler instead of the general one', () => {
    const robots = 'User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nUser-agent: a11ycrawler\nDisallow: /admin';
    expect(allowed(robots, '/about')).toBe(true);
    expect(allowed(robots, '/admin')).toBe(false);
  });

  it('ignores groups for other crawlers, comments and empty rules', () => {
    expect(allowed('User-agent: GPTBot\nDisallow: /', '/')).toBe(true);
    expect(allowed('# note\nUser-agent: * # all\nDisallow: # nothing', '/a')).toBe(true);
    expect(allowed('', '/a')).toBe(true);
  });

  it('compares percent-encoded and raw characters as equal', () => {
    expect(allowed('User-agent: *\nDisallow: /café', '/caf%c3%a9')).toBe(false);
  });

  it('stays fast on a pattern built to backtrack', () => {
    const start = Date.now();
    allowed(`User-agent: *\nDisallow: /${'*a'.repeat(40)}b$`, `/${'a'.repeat(5000)}`);
    expect(Date.now() - start).toBeLessThan(200);
  });
});
