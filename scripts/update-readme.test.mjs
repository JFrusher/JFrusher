import test from 'node:test';
import assert from 'node:assert/strict';
import { renderProjects } from './update-readme.mjs';

test('cards render linked theme-aware cards and blurbs', () => {
  const out = renderProjects({ sections: [{ title: 'T', layout: 'cards', repos: [{ repo: 'A', blurb: 'b' }, { repo: 'B' }] }] });
  assert.match(out, /### T/);
  assert.match(out, /repo=JFrusher\/A&theme=dark/);
  assert.match(out, /- \*\*\[A\]\(https:\/\/github.com\/JFrusher\/A\)\*\* — b/);
  assert.doesNotMatch(out, /\[B\]\(/);
});

test('table renders inside details', () => {
  const out = renderProjects({ sections: [{ title: 'More', layout: 'table', repos: [{ repo: 'A', blurb: 'x' }] }] });
  assert.match(out, /<summary><b>More<\/b><\/summary>/);
  assert.match(out, /\| \[A\]\(https:\/\/github.com\/JFrusher\/A\) \| x \|/);
});

test('bad config fails fast', () => {
  assert.throws(() => renderProjects({ sections: [] }), /non-empty/);
  assert.throws(() => renderProjects({ sections: [{ title: 'T', layout: 'cards', repos: [{ repo: 'a b' }] }] }), /bad repo name/);
  assert.throws(() => renderProjects({ sections: [{ title: 'T', layout: 'grid', repos: [{ repo: 'a' }] }] }), /unknown layout/);
});
