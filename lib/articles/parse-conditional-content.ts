const PRODUCT_BLOCK_RE = /<!--product:([a-z0-9-]+)-->([\s\S]*?)<!--\/product-->/g;

export function renderConditionalContent(html: string, selectedProductSlug: string | null): string {
  if (selectedProductSlug === null) {
    return html.replace(PRODUCT_BLOCK_RE, (_match, _slug, inner) => inner);
  }
  return html.replace(PRODUCT_BLOCK_RE, (_match, slug, inner) =>
    slug === selectedProductSlug ? inner : ""
  );
}
