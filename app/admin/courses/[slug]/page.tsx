import { notFound } from "next/navigation";

import { courseAction, editLessonAction, skillLessonAction, tagLessonAction } from "@/app/admin/actions";
import { Area, Card, Field, Hidden, inputClass, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { findOne } from "@/lib/db/store";
import { requireAdminViewer } from "@/lib/server/context";

export default async function CourseSettings({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Notice }) {
  const { slug } = await params;
  const { store } = await requireAdminViewer();
  const track = await findOne(store, "tracks", { slug });
  if (!track) notFound();
  const [levels, version, skills, proficiencies] = await Promise.all([
    store.find("levels", { orderBy: "position" }),
    track.published_version_id ? findOne(store, "lesson_plan_versions", { id: track.published_version_id }) : null,
    store.find("skill_lessons", { where: { track_id: track.id } }),
    store.find("proficiencies"),
  ]);
  const back = `/admin/courses/${slug}`;
  const check = (name: string, label: string, on: boolean) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={on} />{label}</label>;
  return (
    <Page title={track.title} description="Course settings" notice={searchParams}>
      <Card title="Details">
        <form action={courseAction} className="space-y-2">
          <Hidden back={back} slug={slug} />
          <Field label="Name" name="title" defaultValue={track.title} required />
          <Area label="Summary" name="summary" defaultValue={track.summary} />
          <Field label="App the learner builds" name="app_name" defaultValue={track.app_name} />
          <label className="block text-sm font-medium">Level
            <select name="level" defaultValue={track.level_id ?? ""} className={`mt-1 ${inputClass}`}>
              <option value="">None</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <Field label="Price ($)" name="price" type="number" min={0} step="0.01" defaultValue={track.price_cents / 100} />
          <Field label="Access length in days (empty means lifetime)" name="days" type="number" min={1} defaultValue={track.access_duration_days ?? ""} />
          <Field label="Starter project (GitHub address)" name="starter_repo_url" defaultValue={track.starter_repo_url ?? ""} />
          {check("ends_live", "Ends with the app live", track.ends_live)}
          {check("is_published", "Published", track.is_published)}
          <Button>Save</Button>
        </form>
      </Card>
      <Card title="Lessons">
        <Table head={["Lesson", "Proficiencies", ""]} empty="No published lessons yet." rows={(version?.content.lessons ?? []).map((l) => [
          `${l.number}. ${l.title}`,
          <form key="p" action={tagLessonAction} className="space-y-1">
            <Hidden back={back} slug={slug} lesson={l.id} />
            {proficiencies.map((p) => <label key={p.id} className="mr-3 inline-flex items-center gap-1"><input type="checkbox" name="proficiency" value={p.slug} defaultChecked={l.proficiencies?.includes(p.slug)} />{p.name}</label>)}
            <Button size="sm" variant="outline">Save tags</Button>
          </form>,
          <form key="e" action={editLessonAction}><Hidden back={back} slug={slug} lesson={l.id} /><Button size="sm" variant="outline">Edit</Button></form>,
        ])} />
      </Card>
      <Card title="Skill lessons (optional)">
        <Table head={["Lesson", "Proficiency", "After lesson"]} rows={skills.map((s) => [s.lesson.title, proficiencies.find((p) => p.id === s.proficiency_id)?.name ?? "", s.after_lesson_number])} />
        <form action={skillLessonAction} className="space-y-2">
          <Hidden back={back} track={track.id} />
          <label className="block text-sm font-medium">Skill
            <select name="skill" className={`mt-1 ${inputClass}`}>{proficiencies.filter((p) => p.learnable_by_hand).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
          <Field label="After lesson number" name="after" type="number" min={0} defaultValue={1} />
          <Field label="Title" name="title" required />
          <Area label="Directions" name="body" required />
          <Button size="sm">Add skill lesson</Button>
        </form>
      </Card>
    </Page>
  );
}
