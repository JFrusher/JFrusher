import test from 'node:test';
import assert from 'node:assert/strict';
import { renderProjects, replaceBlock } from './update-readme.mjs';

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

test('blurbs with $ and | survive into the table', () => {
  const out = renderProjects({ sections: [{ title: 'More', layout: 'table', repos: [{ repo: 'A', blurb: 'A | B, `x|y`' }] }] });
  assert.match(out, /\| A \\\| B, `x\\\|y` \|$/m);
});

test('replaceBlock inserts the body literally', () => {
  const out = replaceBlock('<!-- X:START -->\nold\n<!-- X:END -->', 'X', 'Costs $10/month, $& too');
  assert.equal(out, '<!-- X:START -->\nCosts $10/month, $& too\n<!-- X:END -->');
});
