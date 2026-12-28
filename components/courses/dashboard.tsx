import Link from "next/link";

import { cardClass, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { currentCourse, nextStep } from "@/lib/courses/dashboard";
import { listCourses } from "@/lib/courses/queries";
import { lessonSlugs } from "@/lib/reader/access";
import type { Signed } from "@/lib/server/context";
import { CourseCard } from "./course-card";
import { VideoSlot } from "./video-slot";

export async function Dashboard({ store, clock, viewer, flags }: Signed) {
  const [courses, completions, ticks, slots] = await Promise.all([
    listCourses(store, viewer.id, clock.now()),
    store.find("lesson_completions", { where: { user_id: viewer.id } }),
    store.find("lesson_step_progress", { where: { user_id: viewer.id } }),
    store.find("video_slots", { where: { placement: "dashboard" } }),
  ]);
  const lastUse = new Map<string, string>();
  for (const c of courses) {
    const lessonIds = new Set(c.lessons.map((l) => l.id));
    const times = [...completions.filter((x) => x.track_id === c.track.id).map((x) => x.completed_at), ...ticks.filter((t) => lessonIds.has(t.lesson_id)).map((t) => t.completed_at)].sort();
    if (times.length) lastUse.set(c.track.id, times.at(-1)!);
  }
  const mine = courses.filter((c) => c.state !== "none");
  const others = courses.filter((c) => c.state === "none");
  const current = currentCourse(mine, lastUse);
  const done = new Set(completions.filter((c) => c.track_id === current?.track.id).map((c) => c.lesson_id));
  const next = current && nextStep(current, done, new Set(ticks.map((t) => t.step_id)));
  // Reading for the lesson after this one.
  const after = current && next && current.lessons.find((l) => l.number > next.lesson.number);
  const ahead = flags.readAhead === true && flags.library === true && current?.state === "active" && after
    ? await store.find("article", { where: { slug: lessonSlugs(after) }, limit: 3 })
    : [];

  return (
    <div className="space-y-8">
      <PageHeader title={`Hi ${viewer.display_name?.split(" ")[0] ?? "there"}`} />
      {mine.filter((c) => c.state === "unstarted" && c.track.owner_user_id === viewer.id).map((c) => (
        <p key={c.track.id} role="status" className={cardClass}>
          Your course is ready: <Link href={`/courses/${c.track.slug}`} className="font-medium underline">{c.track.title}</Link>. The clock starts when you do.
        </p>
      ))}
      {current && next ? (
        <section aria-label="Continue" className={cardClass}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{current.track.title}</p>
          <h2 className="mt-2 text-xl font-semibold">Lesson {next.lesson.number}: {next.lesson.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{next.step ? `Next: step ${next.step.number}, ${next.step.title}` : "All steps ticked. Check your criteria."}</p>
          <p className="mt-3 text-xs text-muted-foreground">{current.lessons.filter((l) => !l.optional && done.has(l.id)).length} of {current.lessons.filter((l) => !l.optional).length} lessons finished</p>
          <progress className="mt-1 h-2 w-full accent-foreground" value={current.lessons.filter((l) => !l.optional && done.has(l.id)).length} max={current.lessons.filter((l) => !l.optional).length} />
          <Button asChild className="mt-4">
            <Link href={current.state === "active" ? `/courses/${current.track.slug}/lessons/${next.lesson.id}${next.step && next.step.number > 1 ? `#step-${next.step.number}` : ""}` : `/courses/${current.track.slug}`}>
              {current.state === "active" ? "Continue" : "Start course"}
            </Link>
          </Button>
        </section>
      ) : (
        <section className={cardClass}>
          <h2 className="font-semibold">{mine.length ? "Pick up where you left off" : "Choose your first course"}</h2>
          <Button asChild className="mt-4"><Link href="/courses">See courses</Link></Button>
        </section>
      )}
      {flags.videoSlots === true && slots.map((s) => <VideoSlot key={s.id} title={s.title} url={s.video_url} />)}
      {ahead.length > 0 && (
        <section aria-labelledby="ahead">
          <h2 id="ahead" className="mb-3 font-semibold">Read ahead</h2>
          <ul className="grid gap-3 md:grid-cols-3">
            {ahead.map((a) => <li key={a.id}><Link href={`/articles/${a.slug}`} className={`${cardClass} block text-sm font-medium hover:shadow-md`}>{a.article_name}</Link></li>)}
          </ul>
        </section>
      )}
      {mine.length > 0 && (
        <section aria-labelledby="yours">
          <h2 id="yours" className="mb-3 font-semibold">Your courses</h2>
          <div className="grid gap-3 md:grid-cols-2">{mine.map((c) => <CourseCard key={c.track.id} course={c} />)}</div>
        </section>
      )}
      {others.length > 0 && (
        <section aria-labelledby="more">
          <h2 id="more" className="mb-3 font-semibold">Courses to take</h2>
          <div className="grid gap-3 md:grid-cols-2">{others.map((c) => <CourseCard key={c.track.id} course={c} />)}</div>
        </section>
      )}
      {flags.ideaToPlan === true && (
        <section className={cardClass}>
          <h2 className="font-semibold">Have an idea of your own?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Turn it into a course plan.</p>
          <Button asChild variant="outline" className="mt-3"><Link href="/ideas">Plan my idea</Link></Button>
        </section>
      )}
    </div>
  );
}
