/** Format article content once at build time. */
import { readFile } from 'node:fs/promises';
import { imageMetadata } from 'astro/assets/utils';
import { SKIP, visit } from 'unist-util-visit';
import { h } from 'hastscript';

const PUBLIC_DIR = new URL('../../public/', import.meta.url);

const ACRONYMS = new Set([
  'AI',
  'API',
  'APIS',
  'AWS',
  'B2B',
  'B2C',
  'D7',
  'LLM',
  'LLMS',
  'UI',
  'UX',
]);

function humanizeHeading(text) {
  const cleaned = text.trim().replace(/^\[(.*)\]$/, '$1');
  if (cleaned !== cleaned.toUpperCase()) {
    return cleaned;
  }

  return cleaned
    .toLowerCase()
    .split(/\s+/)
    .map((word) => {
      const plain = word.replace(/[^a-z0-9]/gi, '').toUpperCase();
      if (ACRONYMS.has(plain)) {
        return word.replace(/[a-z0-9]+/i, plain);
      }

      return word.replace(/[a-z]/i, (letter) => letter.toUpperCase());
    })
    .join(' ');
}

/**
 * Reserve layout space for an image served from public/.
 * Remote, missing and already sized images are left alone.
 */
async function addIntrinsicSize({ properties }) {
  const { src, width, height } = properties;
  if (typeof src !== 'string' || !/^\/(?!\/)/.test(src) || width != null || height != null) return;

  const file = new URL(`.${src}`, PUBLIC_DIR);
  if (!file.href.startsWith(PUBLIC_DIR.href)) return;

  let data;
  try {
    data = await readFile(file);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }

  const size = await imageMetadata(data, src);
  properties.width = size.width;
  properties.height = size.height;
}

// Shiki sets data-language. Plain Markdown processors use language-* on <code>.
function codeLanguage(node) {
  const { dataLanguage, 'data-language': language } = node.properties;
  if (language || dataLanguage) return (language || dataLanguage).toUpperCase();
  const code = node.children.find((child) => child.tagName === 'code');
  const tag = code?.properties.className?.find((value) => value.startsWith('language-'));
  return tag?.slice('language-'.length).toUpperCase() || 'CODE';
}

export function rehypeBlogTransform() {
  return async (tree) => {
    const images = [];
    let inSection = false;
    visit(tree, 'element', (node, index, parent) => {
      const { tagName, properties } = node;
      if (tagName === 'h2') {
        inSection = true;
        const text = node.children.find((child) => child.type === 'text');
        if (text) text.value = humanizeHeading(text.value);
      } else if (tagName === 'ul' || tagName === 'ol') {
        properties.className = [tagName === 'ul' ? 'post-list' : 'post-numbered-list'];
      } else if (tagName === 'img') {
        // Keep introductory images eager and defer the ones below the first heading.
        if (inSection) properties.loading ??= 'lazy';
        images.push(addIntrinsicSize(node));
      } else if (tagName === 'pre' && parent) {
        const header = h('div.code-header', [h('span.code-lang', codeLanguage(node))]);
        parent.children[index] = h('div.code-block', [header, node]);
        return SKIP;
      }
    });

    // Leave the introduction alone and group the content under each heading.
    const children = [];
    let section;
    for (const node of tree.children) {
      if (node.type === 'element' && node.tagName === 'h2') {
        section = h('div.post-section');
        children.push(section);
      }
      (section ? section.children : children).push(node);
    }
    tree.children = children;
    await Promise.all(images);
  };
}
