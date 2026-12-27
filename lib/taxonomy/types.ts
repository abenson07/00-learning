export type Category = { id: string; slug: string; name: string };
export type Product = { id: string; slug: string; name: string };
export type Topic = {
  id: string;
  slug: string;
  name: string;
  categoryId: string | null;
};
export type TopicMapping = {
  id: string;
  topicId: string;
  productId: string | null;
  articleId: number;
};
