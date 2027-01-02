import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, extractToc, highlightRawContent } from '../src/components/documents/markdown-utils.ts';

test('renders document tables, ordered lists, nested bullets, headings and code into semantic markup', () => {
  const md = '# Project plan\n\n## Scope\n\n| Item | Status |\n| --- | --- |\n| API | **Ready** |\n\n1. First\n2. Second\n   - Nested\n\n```ts\nconst marker = true;\n```';
  const html = renderMarkdown(md);
  assert.match(html, /<table><thead><tr><th scope="col">Item<\/th>/);
  assert.match(html, /<td><strong>Ready<\/strong><\/td>/);
  assert.match(html, /<ol>/);
  assert.match(html, /<ul>/);
  assert.match(html, /<pre><code>const marker = true;/);
  assert.deepEqual(extractToc(md).map(x=>x.id), ['project-plan','scope']);
});
test('escapes untrusted HTML, does not fetch images, and highlights text without corrupting tags', () => {
  const md = '# Code\n\n**Code** [unsafe](javascript:alert(1)) [safe](https://example.com)\n\n<img src=x onerror=alert(1)>\n\n![Tracker](https://example.com/track.png)';
  const html = renderMarkdown(md, { searchQuery: 'code' });
  assert.match(html, /<h1 id="code"><mark class="search-highlight">Code<\/mark><\/h1>/);
  assert.match(html, /<strong><mark class="search-highlight">Code<\/mark><\/strong>/);
  assert.doesNotMatch(html, /<img|href="javascript:/i);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.match(html, /&lt;img/);
  assert.match(highlightRawContent('<script>code</script>', 'code'), /&lt;script&gt;<mark/);
});
