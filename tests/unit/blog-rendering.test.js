import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { rehypeBlogTransform } from '../../src/plugins/rehype-blog-transform.js';

const processor = await createMarkdownProcessor({
  syntaxHighlight: false,
  rehypePlugins: [rehypeBlogTransform],
});

async function renderImages(markdown) {
  const { code } = await processor.render(markdown);
  return [...code.matchAll(/<img\b[^>]*>/g)].map(([tag]) =>
    Object.fromEntries(
      [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])
    )
  );
}

// Paths come from the posts, so an image can change format without a test edit.
for (const [slug, expected] of [
  ['anne-pro-2-qmk', { width: '1440', height: '960' }],
  ['new-tab-productivity', { width: '1280', height: '1300', loading: 'lazy' }],
  ['what-is-personal-software', { width: '1280', height: '720', loading: 'lazy' }],
]) {
  test(`${slug} reserves space for its screenshot`, async () => {
    const source = readFileSync(
      new URL(`../../src/content/blog/${slug}.md`, import.meta.url),
      'utf8'
    );
    const [, alt, src] = source.match(/!\[([^\]]*)\]\(([^)]+)\)/);
    const body = source.replace(/^---\n[\s\S]*?\n---\n/, '');

    assert.deepEqual(await renderImages(body), [{ src, alt, ...expected }]);
  });
}

test('remote and missing images render without guessed dimensions', async () => {
  const images = await renderImages(
    '![Remote](https://example.com/a.png)\n\n![Protocol](//example.com/a.png)\n\n## Later\n\n![Missing](/project-screenshots/missing.webp)'
  );

  assert.deepEqual(images, [
    { src: 'https://example.com/a.png', alt: 'Remote' },
    { src: '//example.com/a.png', alt: 'Protocol' },
    { src: '/project-screenshots/missing.webp', alt: 'Missing', loading: 'lazy' },
  ]);
});

test('code labels belong to the current block even when posts render together', async () => {
  const inputs = ['js', 'css', ''].map((language) =>
    processor.render(`## EXAMPLES\n\n\`\`\`${language}\n123\n\`\`\``)
  );
  const results = await Promise.all(inputs);
  assert.deepEqual(
    results.map(({ code }) => code.match(/class="code-lang">([^<]+)/)?.[1]),
    ['JS', 'CSS', 'CODE']
  );
});
