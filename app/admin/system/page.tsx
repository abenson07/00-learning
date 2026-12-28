import { clockAction, settingAction, textAction } from "@/app/admin/actions";
import { Area, Card, day, Hidden, inputClass, Page, Table, type Notice } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { clockAllowed, EDITABLE_KEYS, serviceStatus } from "@/lib/admin/system";
import { requireAdminViewer } from "@/lib/server/context";

const back = "/admin/system";
const TEXTS = { drafting: "How drafts should be written", reader_ai: "How the reader AI should answer", intake: "How the planning chat should go" } as const;

export default async function System({ searchParams }: { searchParams: Notice }) {
  const { store, config, clock, demo } = await requireAdminViewer();
  const texts = await store.find("admin_texts");
  return (
    <Page title="System" notice={searchParams}>
      <Card title="Services">
        <Table head={["Service", "Running"]} rows={serviceStatus(demo).map((s) => [s.name, s.real ? "Real" : "Stand-in"])} />
      </Card>
      {clockAllowed(demo) && (
        <Card title="Simulated clock">
          <p className="text-sm">The app thinks it is {day(clock.now().toISOString())}.</p>
          <div className="flex flex-wrap gap-2">
            {[[1, "Forward a day"], [7, "Forward a week"], [43, "Forward 43 days"], [0, "Back to now"]].map(([days, label]) => (
              <form key={label} action={clockAction}><Hidden back={back} days={days} /><Button size="sm" variant="outline">{label}</Button></form>
            ))}
          </div>
        </Card>
      )}
      <Card title="Settings">
        {EDITABLE_KEYS.map((key) => (
          <form key={key} action={settingAction} className="grid items-end gap-2 sm:grid-cols-[1fr_auto]">
            <Hidden back={back} /><input type="hidden" name="key" value={key} />
            <label className="text-sm font-medium">{key}<input name="value" defaultValue={String(config[key])} className={`mt-1 ${inputClass}`} /></label>
            <Button size="sm" variant="outline">Save</Button>
          </form>
        ))}
      </Card>
      <Card title="Instructions for the AI">
        {Object.entries(TEXTS).map(([key, label]) => (
          <form key={key} action={textAction} className="space-y-2">
            <Hidden back={back} /><input type="hidden" name="key" value={key} />
            <Area label={label} name="body" defaultValue={texts.find((t) => t.key === key)?.body} />
            <Button size="sm" variant="outline">Save</Button>
          </form>
        ))}
      </Card>
    </Page>
  );
}
