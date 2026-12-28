import { saveSetupAction } from "@/app/setup/actions";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { LogoutButton } from "@/components/logout-button";
import { SetupFields } from "@/components/setup/setup-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireViewer } from "@/lib/server/context";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { error, saved } = await searchParams;
  const context = await requireViewer("/settings");
  const { viewer, flags, demo } = context;
  return (
    <LearnerShell>
      <PageHeader title="Settings" />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      {saved && <p role="status" className="mb-4 text-sm font-medium">Saved.</p>}
      <form action={saveSetupAction} className="max-w-2xl space-y-8">
        <input type="hidden" name="back" value="/settings" />
        <label className="block">
          <span className="font-semibold">Display name</span>
          <Input name="displayName" defaultValue={viewer.display_name ?? ""} className="mt-1" />
        </label>
        {flags.learnerSetup === true && <SetupFields {...context} />}
        <Button>Save</Button>
      </form>
      <section className={`${cardClass} mt-8 max-w-2xl`}>
        <p className="text-sm">Signed in as {viewer.email}</p>
        {demo ? <p className="mt-2 text-sm text-muted-foreground">In the demo, switch people with the button in the corner.</p> : <div className="mt-3"><LogoutButton /></div>}
      </section>
    </LearnerShell>
  );
}
