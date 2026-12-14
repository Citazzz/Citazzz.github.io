// Only expand Markdown prose. Math, code, link destinations and HTML stay intact.
export default function noteSyntax() {
  return function transform(tree) {
    function visit(node, inLink = false) {
      if (!node.children || node.type === 'image') return;
      const linked = inLink || node.type === 'link' || node.type === 'linkReference';
      const output = [];
      let opening = -1;

      for (const child of node.children) {
        if (child.type !== 'text') {
          visit(child, linked);
          output.push(child);
          continue;
        }
        const tokens = /(?<!!)\[\[([^\[\]\n|]+)(?:\|([^\[\]\n]+))?\]\]|(?<!=)==(?!=)/gu;
        let offset = 0;
        for (const match of child.value.matchAll(tokens)) {
          const [raw, target, alias] = match;
          if (target && (linked || !target.trim())) continue;
          if (match.index > offset) output.push({ type: 'text', value: child.value.slice(offset, match.index) });
          offset = match.index + raw.length;
          if (target) {
            // Resolve after Astro has collected every slug and heading.
            output.push({
              type: 'wikiLink',
              data: { hName: 'span', hProperties: { 'data-wiki': target.trim() } },
              children: [{ type: 'text', value: alias?.trim() || target.trim().replace(/^#/, '') }],
            });
          } else if (opening < 0) {
            opening = output.length;
            output.push({ type: 'text', value: '==' });
          } else {
            const children = output.splice(opening + 1);
            output[opening] = { type: 'highlight', data: { hName: 'mark' }, children };
            opening = -1;
          }
        }
        if (!offset) output.push(child);
        else if (offset < child.value.length) output.push({ type: 'text', value: child.value.slice(offset) });
      }
      node.children = output;
    }
    visit(tree);
  };
}
