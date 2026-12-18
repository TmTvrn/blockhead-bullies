import test from 'node:test';
import assert from 'node:assert/strict';
import { logo } from '../src/ui/logo.js';

test('logo renders valid SVG markup for BLOCKHEAD BULLIES', () => {
  const svg = { innerHTML: '' };
  logo(svg);
  const markup = svg.innerHTML;

  assert.ok(markup.length > 0);
  assert.match(markup, /<linearGradient id="BLOCKHEAD"/);
  assert.match(markup, /<linearGradient id="BULLIES"/);
  assert.doesNotMatch(markup, /NaN|Infinity|undefined/);

  const openGroups = (markup.match(/<g\b/g) || []).length;
  const closeGroups = (markup.match(/<\/g>/g) || []).length;
  assert.equal(openGroups, closeGroups);
  assert.ok(openGroups > 0);

  // 16 characters across 5 layered copies each.
  const paths = [...markup.matchAll(/<path\b[^>]*\bd="([^"]*)"/g)];
  assert.equal(paths.length, ('BLOCKHEAD'.length + 'BULLIES'.length) * 5);
  for (const [, d] of paths) {
    assert.match(d, /^M.*Z$/);
  }
});
