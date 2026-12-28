import { Lock } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LearnerShell } from "@/components/layout/learner-shell";
import { LessonContent } from "@/components/lesson/lesson-content";
import { Reader } from "@/components/reader/reader";
import { Button } from "@/components/ui/button";
import { chooseDirections } from "@/lib/lessons/directions";
import { markSeen } from "@/lib/lessons/changed";
import { loadLesson } from "@/lib/lessons/load-lesson";
import { isRefresher } from "@/lib/proficiencies";
import { loadArticle } from "@/lib/reader/article";
import { requireViewer } from "@/lib/server/context";

type Props = {
  params: Promise<{ slug: string; lessonId: string }>;
  searchParams: Promise<{ read?: string; block?: string; error?: string; done?: string }>;
};

export default async function LessonPage({ params, searchParams }: Props) {
  const [{ slug, lessonId }, query] = await Promise.all([params, searchParams]);
  const path = `/courses/${slug}/lessons/${lessonId}`;
  const context = await requireViewer(path);
  const { store, flags } = context;
  const loaded = await loadLesson(context, slug, lessonId);
  if (loaded.kind === "missing") notFound();
  if (loaded.kind === "no-access") redirect(`/courses/${slug}`);
  if (loaded.kind === "locked") {
    return (
      <LearnerShell>
        <Lock className="size-6 text-muted-foreground" aria-hidden />
        <h1 className="mt-3 text-2xl font-semibold">Lesson {loaded.outline.number}: {loaded.outline.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loaded.outline.summary}</p>
        <p className="mt-4 text-sm">Finish the lesson before this one to open it.</p>
        <Button asChild variant="outline" className="mt-4"><Link href={`/courses/${slug}`}>Back to the course</Link></Button>
      </LearnerShell>
    );
  }

  const { course, lesson } = loaded;
  if (loaded.state === "completed") await markSeen(context, course.track.id, lesson.id, course.track.published_version_id!);

  const [products, articles, readRows, videos, reading] = await Promise.all([
    store.find("products"),
    store.find("article", { where: { slug: lesson.foundational_reading.map((r) => r.article_id) } }),
    store.find("article_reads", { where: { user_id: context.viewer.id } }),
    store.find("video_slots", { where: { placement: "lesson", lesson_id: lesson.id } }),
    query.read ? loadArticle(context, query.read) : null,
  ]);
  const tools = (loaded.setup?.coding_tool_ids ?? []).map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined);
  const byHandSkills = (loaded.setup?.learn_by_hand_proficiency_ids ?? []).length
    ? (await store.find("proficiencies", { where: { id: loaded.setup!.learn_by_hand_proficiency_ids } })).map((p) => p.slug)
    : [];
  const remembered = (await cookies()).get(`dir_${course.track.id}`)?.value;
  const directions = Object.fromEntries(
    lesson.steps.map((step) => [
      step.id!,
      chooseDirections({ step, tools, byHandSkills, remembered, flags: { toolDirections: flags.toolDirections === true, learnByHand: flags.learnByHand === true } }),
    ]),
  );
  const cards = lesson.foundational_reading.map((item) => {
    const article = articles.find((a) => a.slug === item.article_id);
    const read = readRows.find((r) => r.article_id === article?.id);
    return {
      ...item,
      read: Boolean(read),
      updated: flags.changedSinceRead === true && Boolean(read && article && read.version_id !== article.current_version_id),
      refresher: flags.proficiencies === true && isRefresher(article?.proficiency_slugs ?? [], loaded.held),
    };
  });

  return (
    <LearnerShell>
      <div className={reading ? "grid gap-8 lg:grid-cols-2" : "mx-auto max-w-3xl"}>
        <LessonContent
          slug={slug}
          trackId={course.track.id}
          courseTitle={course.track.title}
          lesson={lesson}
          reading={cards}
          directions={directions}
          stepsDone={loaded.stepsDone}
          ticked={loaded.ticked}
          reports={loaded.reports}
          quiz={loaded.quiz}
          finished={loaded.state === "completed"}
          justFinished={query.done === "1"}
          nextLessonId={course.lessons.find((l) => l.number > lesson.number && !l.optional)?.id ?? null}
          video={flags.videoSlots === true && videos[0] ? { title: videos[0].title, url: videos[0].video_url } : null}
          error={query.error}
        />
        {reading && (
          <aside aria-label="Reader" className="fixed inset-0 z-50 overflow-y-auto bg-background p-4 lg:sticky lg:top-4 lg:z-auto lg:max-h-[calc(100svh-2rem)] lg:rounded-xl lg:border lg:bg-card lg:p-6">
            <Reader context={context} article={reading} highlightBlock={query.block} closeHref={path} />
          </aside>
        )}
      </div>
    </LearnerShell>
  );
}
