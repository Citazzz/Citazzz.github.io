// Standalone Markdown images use the optional title as the exhibit label.
export default function figureCaptions() {
  return function visit(node) {
    const image = node.children?.[0];
    if (node.type === 'paragraph' && node.children.length === 1 && image.type === 'image') {
      const caption = image.title || image.alt;
      if (!caption) return;
      node.data = { ...node.data, hName: 'figure' };
      node.children.push({
        type: 'paragraph', data: { hName: 'figcaption' },
        children: [{ type: 'text', value: caption }],
      });
      image.title = null;
      return;
    }
    node.children?.forEach(visit);
  };
}
