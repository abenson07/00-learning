import { Lock, CircleCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { startCourseAction } from "@/app/courses/actions";
import { STATE_LABEL } from "@/components/courses/course-card";
import { StarterClone } from "@/components/courses/starter-clone";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { canRead } from "@/lib/access/rules";
import { sweepLapsed } from "@/lib/access/lapse";
import { accessLabel, formatPrice, getCourse, lessonOutline } from "@/lib/courses/queries";
import { lessonStates } from "@/lib/lessons/unlock";
import { requireViewer } from "@/lib/server/context";

export default async function CoursePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ slug }, { error }] = await Promise.all([params, searchParams]);
  const { store, clock, viewer, flags } = await requireViewer(`/courses/${slug}`);
  await sweepLapsed(store, clock.now(), viewer.id);
  const course = await getCourse(store, slug, viewer.id, clock.now());
  if (!course) notFound();
  const { track, lessons, state, enrollment, level } = course;
  const completions = await store.find("lesson_completions", { where: { user_id: viewer.id, track_id: track.id } });
  const states = lessonStates(lessons, new Set(completions.map((c) => c.lesson_id)));
  const open = state !== "none" && canRead(state);
  const next = lessons.find((l) => !l.optional && states.get(l.id) === "unlocked") ?? lessons[0];
  const access = accessLabel(track.access_duration_days);

  return (
    <LearnerShell>
      <PageHeader title={track.title} description={track.description}>
        <div className="mt-3 flex flex-wrap gap-2">
          {level && <Badge variant="secondary">{level.name}</Badge>}
          <Badge variant="outline">{lessons.length} lessons</Badge>
          {access && <Badge variant="outline">{access}</Badge>}
          {state === "none" && <Badge variant="outline">{formatPrice(track.price_cents)}</Badge>}
          {STATE_LABEL[state] && <Badge>{STATE_LABEL[state]}</Badge>}
        </div>
        {track.ends_live && <p className="mt-3 text-sm font-medium">This course ends with your app live.</p>}
      </PageHeader>

      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}

      <div className="mb-8 space-y-6">
        {state === "none" && <Button asChild size="lg"><Link href={`/checkout?course=${track.slug}`}>Buy for {formatPrice(track.price_cents)}</Link></Button>}
        {state === "lapsed" && (
          <div className={cardClass}>
            <p className="font-medium">
              Your access ended{enrollment?.expires_at ? ` on ${new Date(enrollment.expires_at).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })}` : ""}. Your progress is saved.
            </p>
            <Button asChild className="mt-3"><Link href={`/checkout?course=${track.slug}`}>Buy again</Link></Button>
          </div>
        )}
        {state === "queued" && <p className="text-sm text-muted-foreground">This one opens when you finish the course before it.</p>}
        {state === "unstarted" && (
          <form action={startCourseAction} className={cardClass}>
            <p className="font-medium">Your clock hasn&apos;t started.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {access ? `Starting gives you ${track.access_duration_days} days from now.` : "This course has no time limit."}
            </p>
            <input type="hidden" name="trackId" value={track.id} />
            <input type="hidden" name="back" value={`/courses/${track.slug}`} />
            <Button className="mt-3">Start course</Button>
          </form>
        )}
        {open && next && <Button asChild size="lg"><Link href={`/courses/${track.slug}/lessons/${next.id}`}>{state === "completed" ? "Review" : "Continue"}</Link></Button>}
        {open && <StarterClone url={track.starter_repo_url} />}
      </div>

      <ol className="space-y-2" aria-label="Lessons">
        {lessons.map((lesson) => {
          const info = lessonOutline(lesson);
          const status = states.get(lesson.id);
          const linked = open && status !== "locked";
          const body = (
            <div className={`${cardClass} flex items-center gap-4 ${linked ? "hover:shadow-md" : ""}`}>
              <span className="font-mono text-xs text-muted-foreground">{lesson.optional ? "+" : String(info.number).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{info.title}</span>
                <span className="block text-sm text-muted-foreground">{lesson.optional ? "Optional, learn by hand. " : ""}{info.summary}</span>
              </span>
              {status === "completed" ? <CircleCheck className="size-5" aria-label="Finished" /> : !linked ? <Lock className="size-4 text-muted-foreground" aria-label="Locked" /> : null}
            </div>
          );
          return <li key={lesson.id}>{linked ? <Link href={`/courses/${track.slug}/lessons/${lesson.id}`}>{body}</Link> : body}</li>;
        })}
      </ol>
      {flags.lessonQuiz === true && <p className="mt-4 text-xs text-muted-foreground">Each lesson opens when you finish the one before it.</p>}
    </LearnerShell>
  );
}
