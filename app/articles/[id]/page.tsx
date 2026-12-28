import { LearnerShell } from "@/components/layout/learner-shell";
import { Reader } from "@/components/reader/reader";
import { loadArticle } from "@/lib/reader/article";
import { requireViewer } from "@/lib/server/context";

export default async function ArticlePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ block?: string }> }) {
  const [{ id }, { block }] = await Promise.all([params, searchParams]);
  const context = await requireViewer(`/articles/${id}`);
  return (
    <LearnerShell>
      <div className="mx-auto max-w-2xl">
        <Reader context={context} article={await loadArticle(context, id)} highlightBlock={block} />
      </div>
    </LearnerShell>
  );
}
