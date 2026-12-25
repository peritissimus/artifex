import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import {
  shapes,
  groups,
  workCount,
  comparison,
  studyMarkdown,
  ink,
} from '../../src/lib/akar-outputs.js';

const svgPath = (key) => 'public/akar/ink/' + key + '.svg';
const publicPath = (src) => 'public' + src.split('?')[0];

test('each of the 116 drawings occurs once and credits distinct source works', () => {
  assert.equal(shapes.length, 116);
  assert.equal(groups.length, 6);
  const keys = groups.flatMap((group) => group.shapes.map((shape) => shape.key));
  assert.equal(keys.length, 116);
  assert.equal(new Set(keys).size, 116);
  assert.equal(shapes.filter((s) => s.evidence === 'Repeated design').length, 99);
  assert.equal(shapes.filter((s) => s.evidence === 'Related shapes').length, 17);
  assert.equal(shapes.filter((s) => s.licence).length, 9);
  const works = new Set();
  for (const s of shapes) {
    assert.ok(s.tradition && s.name && s.observation && s.description);
    const svg = readFileSync(svgPath(s.key), 'utf8');
    if (s.licence) {
      assert.ok(
        svg.includes('Adaptation shared under ' + s.licence.label + ' · ' + s.licence.url),
        s.key
      );
    }
    const records = new Set(s.sources.map((o) => o.record || o.url));
    assert.ok(records.size >= 2, s.key);
    for (const url of records) {
      assert.ok(svg.includes(url), s.key);
      works.add(url);
    }
    assert.ok(
      s.sources.every((o) => o.licence && o.url.startsWith('https://')),
      s.key
    );
  }
  assert.equal(works.size, 117);
  assert.equal(workCount, works.size);
});

test('the SVGs render to distinct, nonempty images', () => {
  const seen = new Map();
  for (const s of shapes) {
    const image = new Resvg(readFileSync(svgPath(s.key)), {
      fitTo: { mode: 'width', value: 160 },
      font: { loadSystemFonts: false },
    }).render();
    assert.ok(
      image.pixels.some((value, i) => i % 4 === 3 && value > 128),
      s.key
    );
    const hash = createHash('sha256').update(image.asPng()).digest('hex');
    assert.ok(!seen.has(hash), s.key + ' duplicates ' + seen.get(hash));
    seen.set(hash, s.key);
  }
});

test('only the 116 self-contained drawings and four article photos are public', () => {
  const files = readdirSync('public/akar', { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.parentPath + '/' + entry.name);
  const photos = ['quilt-star', 'stepped-diamond'].flatMap((name) =>
    comparison(name).photos.map((photo) => publicPath(photo.src))
  );
  assert.deepEqual(files.sort(), [...photos, ...shapes.map((s) => svgPath(s.key))].sort());
  for (const shape of shapes) {
    const file = svgPath(shape.key);
    const svg = readFileSync(file, 'utf8');
    assert.match(svg, /^<svg [^>]*><title>.+?<\/title><desc>/, file);
    assert.doesNotMatch(
      svg,
      /<(?:script|image|foreignObject)\b|data-guides\b|\bhref="(?!#)/i,
      file
    );
  }
});

test('the Markdown edition includes each illustration, drawing and source link', () => {
  const body = readFileSync('src/content/blog/akar.mdx', 'utf8');
  const text = studyMarkdown(body);
  assert.doesNotMatch(text, /\.astro|<Comparison|<Shapes|\.zip\b/i);
  for (const name of ['quilt-star', 'stepped-diamond']) {
    const { photos } = comparison(name);
    assert.equal(new Set(photos.map((o) => o.source.id)).size, 2);
    for (const photo of photos) {
      assert.ok(text.includes(photo.src) && text.includes(photo.source.url));
      const hash = createHash('sha256')
        .update(readFileSync(publicPath(photo.src)))
        .digest('hex');
      assert.equal(photo.src.split('?v=')[1], hash.slice(0, 12), photo.key);
    }
  }
  for (const s of shapes) {
    assert.ok(text.includes('[' + s.name + '](' + ink(s.key) + ')'), s.key);
    assert.ok(
      s.sources.every((source) => text.includes(source.record || source.url)),
      s.key
    );
  }
});

test('the Markdown list credits each photograph apart from the drawing', () => {
  const lines = studyMarkdown('<Shapes />').split('\n');
  for (const s of shapes) {
    const entries = lines.filter((line) => line.startsWith(`- [${s.name}](${ink(s.key)})`));
    assert.equal(entries.length, 1, s.key);
    const [entry] = entries;
    const terms = s.licence && `(drawing under [${s.licence.label}](${s.licence.url}))`;
    assert.equal(entry.includes('(drawing under '), Boolean(terms), s.key);
    if (terms) assert.ok(entry.includes(terms), s.key);

    for (const o of s.sources) {
      const start = `[${o.title}](${o.record || o.url}) (`;
      const photo = o.record && o.record !== o.url ? `[photo](${o.url})` : 'photo';
      const author = o.author ? ' by ' + o.author : '';
      const licence = o.licenceUrl ? `[${o.licence}](${o.licenceUrl})` : o.licence;
      assert.ok(entry.includes(start + photo + author + ', ' + licence + ')'), s.key + ' ' + o.id);
    }
  }

  // Literal examples: a drawing with its own licence, and a photograph hosted apart from its record.
  const text = lines.join('\n');
  assert.ok(
    text.includes(
      '(drawing under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) · Ajrakh Block Printing'
    )
  );
  assert.ok(
    text.includes(
      '[Ajrakh print 7](https://commons.wikimedia.org/wiki/File:Ajrak_Print_7.jpg) (photo by SMarndi, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/))'
    )
  );
  assert.ok(
    text.includes(
      '(https://www.metmuseum.org/art/collection/search/72821) ([photo](https://commons.wikimedia.org/wiki/File:MET_DP227586.jpg), CC0)'
    )
  );
});
