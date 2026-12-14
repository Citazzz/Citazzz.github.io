import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

test('build linked notes with the production Astro pipeline', t => {
  // Keep fixtures out of the published collection, even while the dev server is running.
  const root = mkdtempSync(resolve('.notes-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of ['astro.config.mjs', 'package.json', 'tsconfig.json', 'src']) {
    cpSync(file, join(root, file), { recursive: true });
  }
  const blog = join(root, 'src/content/blog');
  rmSync(blog, { recursive: true });
  function note(name, title, markdown) {
    mkdirSync(dirname(join(blog, name)), { recursive: true });
    writeFileSync(join(blog, name + '.md'),
      ['---', 'title: ' + title, 'pubDate: 2026-01-01', 'tags: []', '---', '', markdown].join('\n'));
  }
  note('demo', 'Example', [
    '[[二分查找]] and [[cs/binary#循环不变量|invariant]].',
    '[[binary]] [[#Local]] [[missing]] [[duplicate]] [[binary#unknown]]',
    '## Local',
    '==Important **term** and $x^2$==, ==second==, <mark>third</mark>.',
    '$$', 'x = \\frac{1}{2}', '$$',
    '`[[demo]] ==literal==`',
    '```js', 'const a = "[[other]] ==code==";', '```',
    '[external](https://example.org/other.md)',
  ].join('\n\n'));
  note('cs/binary', '二分查找', '## 循环不变量\n\n[Example](../demo.md)');
  note('other', 'Other', '[Example](/blog/demo/)');
  note('a/duplicate', 'A', 'No links');
  note('b/duplicate', 'B', 'No links');
  execFileSync(process.execPath, [resolve('node_modules/astro/astro.js'), 'build', '--force'],
    { cwd: root, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });

  const page = slug => readFileSync(join(root, 'dist/blog', slug, 'index.html'), 'utf8');
  const demo = page('demo');
  const binary = page('cs/binary');
  assert.ok(demo.includes('href="/blog/cs/binary/">二分查找</a>'));
  assert.ok(demo.includes('href="/blog/cs/binary/#' + encodeURIComponent('循环不变量') + '">invariant</a>'));
  assert.ok(binary.includes('id="循环不变量"'));
  assert.ok(demo.includes('href="/blog/demo/#local"'));
  assert.match(demo, /Referenced by <span>02/);
  assert.match(binary, /Referenced by <span>01/);
  assert.ok(binary.includes('href="/blog/demo/">Example</a>'));
  assert.ok(!page('other').includes('Referenced by'));
  assert.ok(!demo.includes('data-wiki') && !demo.includes('#unknown"'));
  assert.ok(!demo.includes('/duplicate/') && !demo.includes('/missing/'));
  assert.ok(demo.includes('https://example.org/other.md'));
  assert.ok(demo.includes('<code>[[demo]] ==literal==</code>'));
  assert.match(demo, /nord-gallery/);
  assert.match(demo, /\[\[other\]\] ==code==/);
  assert.match(demo, /<mark>Important <strong>term<\/strong> and <span class="katex">/);
  assert.ok(demo.includes('<mark>second</mark>') && demo.includes('<mark>third</mark>'));
  assert.match(demo, /katex-display/);
  assert.match(demo, /<mfrac>/);
  assert.ok(!demo.includes('katex-error'));
  assert.ok(readdirSync(join(root, 'dist/_astro')).some(f => /^KaTeX_Main-Regular.*woff2$/.test(f)));
});
