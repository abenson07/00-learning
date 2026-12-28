import { redirect } from "next/navigation";

import { Dashboard } from "@/components/courses/dashboard";
import { LearnerShell } from "@/components/layout/learner-shell";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { listCourses } from "@/lib/courses/queries";
import { findOne } from "@/lib/db/store";
import { getContext, type Signed } from "@/lib/server/context";

export default async function HomePage() {
  const context = await getContext();
  const { store, clock, viewer, flags } = context;
  if (!viewer) {
    const [levels, courses] = await Promise.all([store.find("levels", { orderBy: "position" }), listCourses(store, null, clock.now())]);
    return <MarketingPage levels={levels} courses={courses} ideaToPlan={flags.ideaToPlan === true} />;
  }
  if (flags.learnerSetup === true && viewer.role === "learner" && !(await findOne(store, "learner_setup", { user_id: viewer.id }))?.completed_at) {
    redirect("/setup");
  }
  return (
    <LearnerShell>
      <Dashboard {...(context as Signed)} />
    </LearnerShell>
  );
}
