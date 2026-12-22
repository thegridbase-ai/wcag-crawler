import { describe, expect, it } from 'vitest';
import type { Issue, SharedComponent } from '../types';
import { mergeByRule, problemGroups } from './problem-groups';

const issue = (over: Partial<Issue> = {}): Issue => ({
  ruleId: 'color-contrast', impact: 'serious', description: '', target: 'p', htmlSnippet: '', helpUrl: '', wcagCriteria: ['1.4.3'], ...over,
});
const component = (over: Partial<SharedComponent>): SharedComponent => ({
  id: 'sc_1', label: 'Repeated: A 9B 8BF', region: 'repeated-element', pageCount: 2, pageUrls: ['/a', '/b'], issues: [issue()], ...over,
});
const all = () => true;

describe('problemGroups', () => {
  it('puts all repeated elements into one group with a plain title', () => {
    const groups = problemGroups([component({}), component({ id: 'sc_2', issues: [issue({ target: 'b' })] }), component({ id: 'sc_3', region: 'header' })], [], all);
    expect(groups.map(g => [g.title, g.issueCount])).toEqual([['Repeated on several pages', 2], ['Header', 1]]);
  });

  it('lists shared parts before pages and drops groups the filter emptied', () => {
    const page = { url: 'https://example.com/', title: 'Home', issueCount: 1, issues: [issue({ impact: 'critical' })] };
    const groups = problemGroups([component({})], [page], i => i.impact === 'critical');
    expect(groups.map(g => [g.title, g.isShared])).toEqual([['Home', false]]);
    expect(problemGroups([component({})], [page], all).map(g => g.isShared)).toEqual([true, false]);
  });
});

describe('mergeByRule', () => {
  it('keeps every place and page, worst problem first', () => {
    const merged = mergeByRule([
      issue({ target: 'a', affectedPageUrls: ['/1'] }),
      issue({ target: 'b', affectedPageUrls: ['/1', '/2'] }),
      issue({ ruleId: 'image-alt', impact: 'critical' }),
    ]);
    expect(merged.map(i => i.ruleId)).toEqual(['image-alt', 'color-contrast']);
    expect(merged[1].allTargets).toEqual(['a', 'b']);
    expect(merged[1].affectedPageUrls).toEqual(['/1', '/2']);
  });
});
