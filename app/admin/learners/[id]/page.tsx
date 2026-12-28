import { notFound } from "next/navigation";

import { bulkFlagAction, clearFlagAction, timingAction } from "@/app/admin/actions";
import { Card, day, Field, Hidden, inputClass, money, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { learnerProfile } from "@/lib/admin/analytics";
import { personFlags } from "@/lib/admin/flags";
import { formatPrice } from "@/lib/courses/queries";
import { requireAdminViewer } from "@/lib/server/context";

const WHERE = { personal: "Set for them", global: "Everyone's default", default: "Built-in default", dependencyOff: "Off because of" };

export default async function LearnerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Notice }) {
  const { id } = await params;
  const { store, clock, config } = await requireAdminViewer();
  const [person, flags, own] = await Promise.all([learnerProfile(store, id), personFlags(store, clock, id), store.find("user_flags", { where: { user_id: id } })]);
  if (!person) notFound();
  const back = `/admin/learners/${id}`;
  return (
    <Page title={person.profile.display_name ?? person.profile.email} description={person.profile.email} notice={searchParams}>
      <Card title="Courses">
        <Table head={["Course", "Status", "Ends", "Lessons done", "Change length (days)"]} rows={person.courses.map((c) => [
          c.title, c.enrollment.status, c.enrollment.expires_at ? day(c.enrollment.expires_at) : "", c.finished,
          <form key="t" action={timingAction} className="flex items-end gap-2">
            <Hidden back={back} user={id} track={c.enrollment.track_id} />
            <Field label="" aria-label={`Days for ${c.title}`} name="days" type="number" min={1} defaultValue={c.enrollment.access_days_override ?? ""} />
            <Button size="sm" variant="outline">Set</Button>
          </form>,
        ])} />
      </Card>
      <Card title="Work">
        <Table head={["Lesson", "Active minutes"]} rows={person.lessons.map((l) => [l.id, l.minutes])} />
        <Table head={["Quiz", "Try", "Score", "Passed"]} rows={person.quizzes.map((q) => [q.lesson, q.attempt, q.score, q.passed ? "Yes" : "No"])} />
        <Table head={["Report", "What they said"]} rows={person.reports.map((r) => [r.criterion, r.text])} />
      </Card>
      <Card title="Questions they asked">
        <Table head={["Question"]} rows={person.questions.map((q) => [q])} />
      </Card>
      <Card title="Setup, purchases and cost">
        <p className="text-sm">Uses: {person.setup.join(", ") || "not said"}. AI cost so far: {money(person.aiCostMicro)}.</p>
        <Table head={["Bought", "Paid", "When"]} rows={person.purchases.map((p) => [p.items.join(", "), formatPrice(p.price_cents), day(p.created_at)])} />
      </Card>
      <Card title="What this person can see">
        <Table head={["Feature", "Value", "Why", "Expires", ""]} rows={flags.map((f) => [
          f.key, String(f.value), `${WHERE[f.origin]}${f.blockedBy ? ` ${f.blockedBy}` : ""}`,
          own.find((o) => o.key === f.key)?.expires_at?.slice(0, 10) ?? "",
          own.some((o) => o.key === f.key) && !f.key.startsWith("course:") ? (
            <form key="c" action={clearFlagAction}><Hidden back={back} user={id} /><input type="hidden" name="key" value={f.key} /><Button size="sm" variant="outline">Clear</Button></form>
          ) : null,
        ])} />
        <form action={bulkFlagAction} className="flex flex-wrap items-end gap-2">
          <Hidden back={back} people={id} />
          <label className="text-sm font-medium">Change<select name="key" className={`mt-1 ${inputClass}`}>{flags.filter((f) => !f.key.startsWith("ab:")).map((f) => <option key={f.key}>{f.key}</option>)}</select></label>
          <label className="text-sm font-medium">To<select name="value" className={`mt-1 ${inputClass}`}><option value="true">On</option><option value="false">Off</option></select></label>
          <Field label="For days" name="days" type="number" min={1} defaultValue={config.manualFlagDefaultDays} />
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="never" />Never expires</label>
          <Button size="sm">Set</Button>
        </form>
      </Card>
    </Page>
  );
}
