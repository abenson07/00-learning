import { createTextAction, newCourseAction } from "@/app/admin/actions";
import { Area, Card, Field, Hidden, inputClass, Page, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireAdminViewer } from "@/lib/server/context";

const back = "/admin/create";

export default async function CreatePage({ searchParams }: { searchParams: Notice }) {
  const { store } = await requireAdminViewer();
  const levels = await store.find("levels", { orderBy: "position" });
  return (
    <Page title="Create" description="Everything lands in Review first." notice={searchParams}>
      <Card title="Write from your notes">
        <form action={createTextAction} className="space-y-2">
          <Hidden back={back} />
          <Area label="What should it cover?" name="text" rows={6} required />
          <Button>Draft it</Button>
        </form>
      </Card>
      <Card title="New course">
        <form action={newCourseAction} className="space-y-2">
          <Hidden back={back} />
          <label className="block text-sm font-medium">Level
            <select name="level" className={`mt-1 ${inputClass}`}>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          </label>
          <Field label="App the learner builds" name="app" required />
          <Area label="Brief" name="brief" rows={5} required />
          <Button>Draft the course</Button>
        </form>
      </Card>
    </Page>
  );
}
