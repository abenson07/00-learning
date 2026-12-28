import { redirect } from "next/navigation";

import { saveSetupAction } from "@/app/setup/actions";
import { PageHeader } from "@/components/layout/learner-shell";
import { SetupFields } from "@/components/setup/setup-fields";
import { Button } from "@/components/ui/button";
import { requireViewer } from "@/lib/server/context";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const context = await requireViewer("/setup");
  if (context.flags.learnerSetup !== true) redirect("/");
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 pb-24">
      <PageHeader title="Set up your workspace" description="This shapes the directions you see. You can change it later in Settings." />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      <form action={saveSetupAction} className="space-y-8">
        <SetupFields {...context} />
        <div className="flex gap-3">
          <Button>Save</Button>
          <Button variant="ghost" name="skip" value="1">Skip for now</Button>
        </div>
      </form>
    </main>
  );
}
