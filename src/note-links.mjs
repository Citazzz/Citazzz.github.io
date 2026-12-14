import { posix as path } from 'node:path';
import { parseFragment, serialize } from 'parse5';

const key = value => value.trim().normalize('NFC').toLowerCase();
const stem = value => value.replace(/\.md$/i, '');
const urlFor = slug => '/blog/' + slug.split('/').map(encodeURIComponent).join('/') + '/';

function decode(value) {
  try { return decodeURIComponent(value); }
  catch { return value; }
}

// Build the graph once per collection, including links to notes that appear later.
export function linkNotes(posts, warn = console.warn) {
  const paths = new Map();
  const names = new Map();
  const incoming = new Map();
  function register(map, name, post) {
    if (!name) return;
    const id = key(name);
    // Never silently choose between duplicate titles or filenames.
    map.set(id, map.has(id) && map.get(id) !== post ? null : post);
  }
  for (const post of posts) {
    register(paths, post.slug, post);
    register(paths, stem(post.id), post);
    register(names, path.basename(stem(post.id)), post);
    register(names, post.data.title, post);
    incoming.set(post, new Set());
  }

  function resolve(source, ref, wiki) {
    if (!wiki && /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return;
    const hash = ref.indexOf('#');
    const raw = hash < 0 ? ref : ref.slice(0, hash);
    const heading = hash < 0 ? '' : decode(ref.slice(hash + 1)).trim();
    const target = wiki ? raw.trim() : decode(raw.split('?')[0]);
    let post;
    if (!target) post = source;
    else if (target.startsWith('/blog/')) post = paths.get(key(target.slice(6).replace(/\/$/, '')));
    else if (wiki || /\.md$/i.test(target)) {
      const name = stem(target);
      const local = key(path.join(path.dirname(source.id), name));
      const root = key(name.replace(/^\//, ''));
      if (paths.has(local)) post = paths.get(local);
      else if (paths.has(root)) post = paths.get(root);
      else if (wiki) post = names.get(key(target));
    }
    if (!post) return;
    let fragment = '';
    if (heading) {
      const headings = post.rendered.metadata?.headings ?? [];
      const match = headings.find(h => h.slug === heading) ??
        headings.find(h => key(h.text) === key(heading));
      if (match) fragment = '#' + encodeURIComponent(match.slug);
      else if (wiki) return;
    }
    if (source !== post) incoming.get(post).add(source);
    return urlFor(post.slug) + fragment;
  }

  const pages = posts.map(source => {
    const { html } = source.rendered;
    if (!html.includes('data-wiki') && !html.includes('<a ')) return html;
    const tree = parseFragment(html);
    let changed = false;
    function visit(node) {
      if (['code', 'pre', 'math', 'script', 'style'].includes(node.tagName)) return;
      const wiki = node.tagName === 'span' && node.attrs.find(a => a.name === 'data-wiki');
      const link = node.tagName === 'a' && node.attrs.find(a => a.name === 'href');
      if (wiki || link) {
        const ref = (wiki || link).value;
        const url = resolve(source, ref, !!wiki);
        if (wiki) {
          changed = true;
          node.attrs = [];
          if (url) {
            node.nodeName = node.tagName = 'a';
            node.attrs.push({ name: 'href', value: url });
          } else {
            warn(`[notes] ${source.id}: missing or ambiguous [[${ref}]]`);
          }
        } else if (url && /\.md(?:#|$)/i.test(ref)) {
          link.value = url;
          changed = true;
        }
        return;
      }
      node.childNodes?.forEach(visit);
    }
    visit(tree);
    return changed ? serialize(tree) : html;
  });

  return posts.map((post, index) => ({
    html: pages[index],
    backlinks: [...incoming.get(post)]
      .sort((a, b) => b.data.pubDate - a.data.pubDate || a.slug.localeCompare(b.slug))
      .map(source => ({ url: urlFor(source.slug), title: source.data.title })),
  }));
}
