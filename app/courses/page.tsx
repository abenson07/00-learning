import Link from "next/link";

import { CourseCard } from "@/components/courses/course-card";
import { LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { listCourses } from "@/lib/courses/queries";
import { requireViewer } from "@/lib/server/context";

export default async function CoursesPage() {
  const { store, clock, viewer, flags } = await requireViewer("/courses");
  const [levels, courses] = await Promise.all([store.find("levels", { orderBy: "position" }), listCourses(store, viewer.id, clock.now())]);
  return (
    <LearnerShell>
      <PageHeader title="Courses" description="Pick a level. Each course has its own clock, which starts when you start it.">
        {flags.multiCourseBundle === true && (
          <Button asChild variant="outline" size="sm" className="mt-3"><Link href="/checkout">Buy several at once</Link></Button>
        )}
      </PageHeader>
      <div className="space-y-8">
        {levels.map((level) => {
          const list = courses.filter((c) => c.track.level_id === level.id);
          return (
            <section key={level.id} aria-label={level.name}>
              <h2 className="font-semibold">{level.name}</h2>
              <p className="mb-3 text-sm text-muted-foreground">{level.description}</p>
              {list.length === 0 ? (
                <p className="text-sm text-muted-foreground">No course for this level yet.</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">{list.map((c) => <CourseCard key={c.track.id} course={c} />)}</div>
              )}
            </section>
          );
        })}
      </div>
    </LearnerShell>
  );
}
