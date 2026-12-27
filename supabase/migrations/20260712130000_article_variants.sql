alter table public.article
  add column derived_from_article_id bigint references public.article (id) on delete set null;

create index article_derived_from_article_id_idx on public.article (derived_from_article_id);
