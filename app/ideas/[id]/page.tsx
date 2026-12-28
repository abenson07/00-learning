import Link from "next/link";
import { notFound } from "next/navigation";

import { approveBriefAction, buyNextAction, intakeAction, payAction, tierAction } from "@/app/ideas/actions";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/courses/queries";
import { findOne } from "@/lib/db/store";
import { ideaPrice } from "@/lib/ideas/flow";
import { IDEA_STATE_LABEL } from "@/lib/ideas/labels";
import { requireViewer } from "@/lib/server/context";

const radio = "flex items-start gap-3 rounded-lg border border-border p-3 text-sm has-[:checked]:border-foreground";

export default async function IdeaPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const { store, viewer, flags, config } = await requireViewer(`/ideas/${id}`);
  const project = await findOne(store, "idea_projects", { id, user_id: viewer.id });
  if (flags.ideaToPlan !== true || !project) notFound();
  const [tiers, messages, courses, tracks] = await Promise.all([
    store.find("size_tiers", { orderBy: "position" }),
    store.find("idea_messages", { where: { project_id: id }, orderBy: "created_at" }),
    store.find("idea_courses", { where: { project_id: id }, orderBy: "position" }),
    store.find("tracks", { where: { owner_user_id: viewer.id } }),
  ]);
  const tier = tiers.find((t) => t.id === project.tier_id);
  const hidden = <input type="hidden" name="id" value={id} />;
  const all = tier && ideaPrice(tier, project, { shared: false, allCourses: true }, config);
  const first = tier && ideaPrice(tier, project, { shared: false, allCourses: false }, config);

  return (
    <LearnerShell>
      <PageHeader title={IDEA_STATE_LABEL[project.state]} description={project.description} />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <div className="max-w-2xl space-y-4">
        {project.state === "describing" && (
          <form action={tierAction} className={`${cardClass} space-y-3`}>
            {hidden}
            <p className="font-medium">{project.suggested_tier_id ? "We think this is the size. Change it if not." : "We couldn't size this one. Which fits?"}</p>
            {tiers.map((t) => (
              <label key={t.id} className={radio}>
                <input type="radio" name="tier" value={t.id} required defaultChecked={t.id === project.suggested_tier_id} className="mt-1" />
                <span><span className="font-medium">{t.name}</span><span className="block text-muted-foreground">{t.covers}</span></span>
              </label>
            ))}
            <Button>Continue</Button>
          </form>
        )}
        {project.state === "awaiting_quote" && <p className={cardClass}>This one is bigger than our set sizes. Alex will send a price, and it shows here.</p>}
        {project.state === "awaiting_payment" && all && first && (
          <form action={payAction} className={`${cardClass} space-y-3`}>
            {hidden}
            {project.quoted_price_cents !== null && <p className="font-medium">Your quote: {formatPrice(project.quoted_price_cents)} for {project.quoted_course_count} course(s).</p>}
            <label className={radio}><input type="radio" name="offering" value="generation" defaultChecked className="mt-1" />Course only</label>
            <label className={radio}><input type="radio" name="offering" value="guided" className="mt-1" />
              <span>Guided, with time from Alex
                <select name="mode" aria-label="Guided format" className="ml-2 rounded border border-input bg-background"><option value="one_on_one">One-on-one</option><option value="cohort">Cohort</option></select>
              </span>
            </label>
            {all.count > 1 && (
              <>
                <label className={radio}><input type="radio" name="courses" value="first" defaultChecked className="mt-1" />First course: {formatPrice(first.total)}</label>
                <label className={radio}><input type="radio" name="courses" value="all" className="mt-1" />All {all.count}: {formatPrice(all.total)}</label>
              </>
            )}
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" name="shared" defaultChecked className="mt-1" />
              Let Build School reuse this course for others{config.sharedDiscountPercent ? ` (${config.sharedDiscountPercent}% off)` : ""}
            </label>
            <Button>Confirm and pay {all.count === 1 ? formatPrice(all.total) : ""}</Button>
          </form>
        )}
        {project.state === "intake" && (
          <div className="space-y-3">
            <ul className="space-y-2">
              {messages.map((m) => <li key={m.id} className={`whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "ml-8 bg-muted" : "mr-4 border bg-card"}`}>{m.content}</li>)}
            </ul>
            <form action={intakeAction} className="flex gap-2">
              {hidden}
              <input name="message" required aria-label="Your answer" placeholder={messages.length ? "Your answer" : "Tell us more about it"} className="min-h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" />
              <Button>Send</Button>
            </form>
            {project.brief && (
              <form action={approveBriefAction} className={`${cardClass} space-y-2`}>
                {hidden}
                <label className="block text-sm font-medium">The brief
                  <textarea name="brief" defaultValue={project.brief} rows={8} className="mt-1 w-full rounded-md border border-input bg-background p-2" />
                </label>
                <Button>Approve and build</Button>
              </form>
            )}
          </div>
        )}
        {project.state === "generating" && <p className={cardClass}>Your course is being written. Check back shortly.</p>}
        {(project.state === "in_review" || project.state === "revising") && <p className={cardClass}>Alex is looking it over. It shows up on your dashboard when it&apos;s ready.</p>}
        {project.state === "failed" && <p className={cardClass}>Something went wrong building it. Alex has been told and can run it again.</p>}
        {courses.length > 0 && (
          <ol className="space-y-2" aria-label="Courses in this plan">
            {courses.map((c) => {
              const track = tracks.find((t) => t.id === c.track_id && t.is_published);
              return (
                <li key={c.position} className={`${cardClass} flex items-center justify-between gap-3`}>
                  <span>Course {c.position}</span>
                  {track ? (
                    <Button asChild variant="outline" size="sm"><Link href={`/courses/${track.slug}`}>Open</Link></Button>
                  ) : c.bought ? (
                    <span className="text-sm text-muted-foreground">On its way</span>
                  ) : (
                    <form action={buyNextAction}>{hidden}<input type="hidden" name="position" value={c.position} /><Button size="sm">Buy</Button></form>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </LearnerShell>
  );
}
