import { createClient } from "@/lib/supabase/server";

export async function getRelevantArticlesForTopic(
  topicId: string,
  productId: string | null,
) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("topic_mappings")
    .select("article_id, product_id")
    .eq("topic_id", topicId)
    .or(
      productId
        ? `product_id.eq.${productId},product_id.is.null`
        : "product_id.is.null",
    );
  if (!data) return [];
  const productSpecific = data.filter(
    (row) => row.product_id === productId && productId !== null,
  );
  const general = data.filter((row) => row.product_id === null);
  return (productSpecific.length > 0 ? productSpecific : general).map(
    (row) => row.article_id as number,
  );
}
