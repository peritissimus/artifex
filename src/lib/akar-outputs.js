// Build the article from the static drawings and their editorial credits.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import display from '../data/akar-display.json' with { type: 'json' };

if (display.version !== 2) throw new Error('Expected the individual Ākār drawings and credits.');

export const workCount = Object.keys(display.works).length;
export const shapes = display.shapes.map((shape) => {
  const { key, family, sha256 } = shape;
  const svg = readFileSync('public/akar/ink/' + key + '.svg', 'utf8');
  if (createHash('sha256').update(svg).digest('hex') !== sha256) {
    throw new Error('The Ākār drawing and credits come from different releases for ' + key);
  }
  const sources = shape.sources.map(({ id, key }) => ({ id, key, ...display.works[id] }));
  const records = new Set(sources.map((s) => s.record || s.url));
  if (
    !display.families[family] ||
    !['Repeated design', 'Related shapes'].includes(shape.evidence) ||
    sources.some((s) => !s.url || !s.licence) ||
    records.size < 2
  ) {
    throw new Error('Incomplete drawing or sources for ' + key);
  }

  // Read the drawing's own licence, which can differ from the photograph's.
  const match = svg.match(
    /Adaptation shared under ([^·\n]+) · (https:\/\/creativecommons\.org\/licenses\/[^\s<]+)/
  );
  const licence = match && { label: match[1], url: match[2] };
  return { ...shape, sources, licence };
});

const versions = new Map(shapes.map((s) => [s.key, s.sha256.slice(0, 12)]));
export const ink = (key) => '/akar/ink/' + key + '.svg?v=' + versions.get(key);
export const groups = Object.entries(display.families).map(([id, name]) => ({
  id,
  name,
  shapes: shapes.filter((shape) => shape.family === id),
}));

// Four published details illustrate the two kinds of evidence in the essay.
const comparisons = {
  'quilt-star': [
    {
      key: 'kantha-star-flower',
      image: 'minneapolis',
      width: 622,
      height: 640,
      label: 'Kantha cloth',
      alt: 'Broad red and black diamond petals touching edge to edge on cream cloth.',
    },
    {
      key: 'kantha-star-flower-3',
      image: 'honolulu',
      width: 640,
      height: 602,
      label: 'Bed cover',
      alt: 'Eight narrow petals with pale gaps between them and a small knot at the centre.',
    },
  ],
  'stepped-diamond': [
    {
      key: 'phulkari-lozenge',
      image: 'phulkari-1925-475',
      width: 640,
      height: 640,
      label: 'Shawl 1925.475',
      alt: 'A stepped diamond in pale silk enclosing four small diamonds.',
    },
    {
      key: 'phulkari-white-diamond',
      image: 'phulkari-1940-595',
      width: 640,
      height: 602,
      label: 'Shawl 1940.595',
      alt: 'A second silk diamond with a single diamond nested inside it.',
    },
  ],
};

export function comparison(name) {
  const shape = shapes.find((s) => s.key === name);
  const photos = comparisons[name].map((photo) => {
    const source = shape.sources.find((s) => s.key === photo.key);
    if (!source) throw new Error('Missing source photo for ' + photo.key);
    const path = '/akar/details/' + photo.image + '.webp';
    const version = createHash('sha256')
      .update(readFileSync('public' + path))
      .digest('hex');
    return { ...photo, src: path + '?v=' + version.slice(0, 12), source };
  });
  return { shape, photos };
}

// Credit the photograph separately from the drawing, which can have its own licence.
function originalMarkdown({ title, record, url, author, licence, licenceUrl }) {
  const photo = record && record !== url ? `[photo](${url})` : 'photo';
  const terms = licenceUrl ? `[${licence}](${licenceUrl})` : licence;
  const credit = author ? `${photo} by ${author}` : photo;
  return `[${title}](${record || url}) (${credit}, ${terms})`;
}

// The site's Markdown version must work without an MDX renderer.
export function studyMarkdown(body) {
  const index = groups.map(({ name, shapes }) => {
    const entries = shapes.map((shape) => {
      const { licence } = shape;
      const originals = shape.sources.map(originalMarkdown);
      const drawing = `[${shape.name}](${ink(shape.key)})`;
      const terms = licence ? ` (drawing under [${licence.label}](${licence.url}))` : '';
      return `- ${drawing}${terms} · ${shape.tradition} · ${shape.evidence} · ${originals.join(', ')}`;
    });
    return `### ${name}\n\n${entries.join('\n')}`;
  });

  return body
    .replace(/^import .+\.astro['"];?\s*$/gm, '')
    .replace(/<Comparison name=['"]([^'"]+)['"]\s*\/>/g, (_, name) => {
      const { shape, photos } = comparison(name);
      const details = photos.map(({ alt, src, source }) => {
        const credit = [source.museum, source.number, source.author, source.licence]
          .filter(Boolean)
          .join(' · ');
        return `[![${alt}](${src})](${source.url}) ${credit}`;
      });
      return [...details, `![${shape.name}](${ink(name)})`].join('\n\n');
    })
    .replaceAll('](#', '](/blog/akar#')
    .replace(/<Shapes\s*\/>/, index.join('\n\n'));
}
