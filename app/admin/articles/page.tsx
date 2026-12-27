import { flagArticleForUpdate, updateArticleClassification, updateArticleDerivedFrom } from "@/app/admin/articles/actions";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

async function saveArticleClassification(articleId: number, formData: FormData) {
  "use server";
  const categoryId = String(formData.get("categoryId") ?? "");
  const productId = String(formData.get("productId") ?? "");
  await updateArticleClassification(articleId, {
    categoryId: categoryId || null,
    productId: productId || null,
  });
}

async function saveArticleDerivedFrom(articleId: number, formData: FormData) {
  "use server";
  const raw = String(formData.get("derivedFromArticleId") ?? "");
  const derivedFromArticleId = raw ? Number(raw) : null;
  await updateArticleDerivedFrom(articleId, derivedFromArticleId);
}

async function submitFlagForUpdate(articleId: number, formData: FormData) {
  "use server";
  const reason = String(formData.get("reason") ?? "").trim();
  if (!reason) return;
  await flagArticleForUpdate(articleId, reason);
}

export default async function AdminArticlesPage() {
  const supabase = await createClient();
  const [{ data: articles }, { data: categories }, { data: products }] =
    await Promise.all([
      supabase
        .from("article")
        .select("id, article_name, category_id, product_id, derived_from_article_id")
        .order("id"),
      supabase.from("categories").select("id, name").order("name"),
      supabase.from("products").select("id, name").order("name"),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Article classification</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set primary category, product, and derivation source for each article.
        </p>
      </div>

      <ul className="space-y-4">
        {(articles ?? []).map((article) => (
          <li key={article.id} className="rounded-md border p-4 space-y-3">
            <p className="font-medium">
              {article.article_name ?? `Article ${article.id}`}
            </p>
            <form
              action={saveArticleClassification.bind(null, article.id)}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 text-sm">
                Category
                <select
                  name="categoryId"
                  defaultValue={article.category_id ?? ""}
                  className="h-9 rounded-md border border-input bg-background px-2"
                >
                  <option value="">None</option>
                  {(categories ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Product
                <select
                  name="productId"
                  defaultValue={article.product_id ?? ""}
                  className="h-9 rounded-md border border-input bg-background px-2"
                >
                  <option value="">None</option>
                  {(products ?? []).map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit" size="sm">
                Save
              </Button>
            </form>
            <form
              action={saveArticleDerivedFrom.bind(null, article.id)}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 text-sm">
                Derived from
                <select
                  name="derivedFromArticleId"
                  defaultValue={article.derived_from_article_id ?? ""}
                  className="h-9 rounded-md border border-input bg-background px-2"
                >
                  <option value="">None</option>
                  {(articles ?? [])
                    .filter((a) => a.id !== article.id)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.article_name ?? `Article ${a.id}`}
                      </option>
                    ))}
                </select>
              </label>
              <Button type="submit" size="sm" variant="outline">
                Save derivation
              </Button>
            </form>
            <form
              action={submitFlagForUpdate.bind(null, article.id)}
              className="flex flex-wrap items-end gap-3"
            >
              <label className="flex flex-col gap-1 text-sm">
                Flag for update — reason
                <input
                  name="reason"
                  type="text"
                  placeholder="Describe what needs updating…"
                  className="h-9 w-64 rounded-md border border-input bg-background px-2 text-sm"
                />
              </label>
              <Button type="submit" size="sm" variant="outline">
                Flag for update
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
