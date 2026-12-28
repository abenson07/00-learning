import { Award } from "lucide-react";

import { CourseCard } from "@/components/courses/course-card";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { listCourses } from "@/lib/courses/queries";
import { requireViewer } from "@/lib/server/context";

export default async function ProfilePage() {
  const { store, viewer, clock, flags } = await requireViewer("/profile");
  const [all, earned, courses] = await Promise.all([
    store.find("proficiencies"),
    store.find("user_proficiencies", { where: { user_id: viewer.id } }),
    listCourses(store, viewer.id, clock.now()),
  ]);
  const held = all.filter((p) => earned.some((e) => e.proficiency_id === p.id));
  const mine = courses.filter((c) => c.state !== "none");
  return (
    <LearnerShell>
      <PageHeader title={viewer.display_name ?? "Your profile"} />
      {flags.proficiencies === true && (
        <section aria-labelledby="can" className="mb-8">
          <h2 id="can" className="mb-3 font-semibold">What you can do</h2>
          {held.length === 0 ? (
            <p className="text-sm text-muted-foreground">Finish a lesson to earn your first one.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {held.map((p) => (
                <li key={p.id} className={`${cardClass} flex gap-3`}>
                  {flags.badges === true &&
                    (p.badge_image_path ? (
                      // eslint-disable-next-line @next/next/no-img-element -- badge art from storage
                      <img src={p.badge_image_path} alt="" className="size-10" />
                    ) : (
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage/60"><Award className="size-5" aria-hidden /></span>
                    ))}
                  <span>
                    <span className="block font-medium">{flags.badges === true ? (p.badge_name ?? p.name) : p.name}</span>
                    <span className="block text-sm text-muted-foreground">{p.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <section aria-labelledby="yours">
        <h2 id="yours" className="mb-3 font-semibold">Your courses</h2>
        {mine.length === 0 ? <p className="text-sm text-muted-foreground">No courses yet.</p> : <div className="grid gap-3 md:grid-cols-2">{mine.map((c) => <CourseCard key={c.track.id} course={c} />)}</div>}
      </section>
    </LearnerShell>
  );
}
