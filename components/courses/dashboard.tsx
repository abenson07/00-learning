import Link from "next/link";

import { cardClass, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { listCourses } from "@/lib/courses/queries";
import type { Signed } from "@/lib/server/context";
import { CourseCard } from "./course-card";

export async function Dashboard({ store, clock, viewer, flags }: Signed) {
  const [courses, completions, slots] = await Promise.all([
    listCourses(store, viewer.id, clock.now()),
    store.find("lesson_completions", { where: { user_id: viewer.id } }),
    store.find("video_slots", { where: { placement: "dashboard" } }),
  ]);
  const mine = courses.filter((c) => c.state !== "none");
  const current = mine.find((c) => c.state === "active") ?? mine.find((c) => c.state === "unstarted");
  const done = new Set(completions.filter((c) => c.track_id === current?.track.id).map((c) => c.lesson_id));
  const next = current?.lessons.find((l) => !done.has(l.id)) ?? current?.lessons.at(-1);
  const video = flags.videoSlots === true ? slots.find((s) => s.video_url) : undefined;

  return (
    <div className="space-y-8">
      <PageHeader title={`Hi ${viewer.display_name?.split(" ")[0] ?? "there"}`} />
      {current && next ? (
        <section aria-label="Continue" className={cardClass}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{current.track.title}</p>
          <h2 className="mt-2 text-xl font-semibold">Lesson {next.number}: {next.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{next.summary ?? next.subtitle}</p>
          <p className="mt-3 text-xs text-muted-foreground">{done.size} of {current.lessons.length} lessons finished</p>
          <progress className="mt-1 h-2 w-full" value={done.size} max={current.lessons.length} />
          <Button asChild className="mt-4">
            <Link href={current.state === "active" ? `/courses/${current.track.slug}/lessons/${next.id}` : `/courses/${current.track.slug}`}>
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
      {video && <video controls className="w-full rounded-xl" src={video.video_url!}><track kind="captions" /></video>}
      {mine.length > 0 && (
        <section aria-labelledby="yours">
          <h2 id="yours" className="mb-3 font-semibold">Your courses</h2>
          <div className="grid gap-3 md:grid-cols-2">{mine.map((c) => <CourseCard key={c.track.id} course={c} />)}</div>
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
