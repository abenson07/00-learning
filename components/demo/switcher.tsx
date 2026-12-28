import { resetDemoData, runDemoScenario, switchDemoUser } from "@/app/demo/actions";
import { isDemoMode } from "@/lib/demo/mode";
import { getViewerId } from "@/lib/server/context";
import { PERSONAS } from "@/supabase/seed/learners";

const SCENARIO_LABELS = {
  lapse: "Mina's access runs out",
  "guide-change": "A watched guide page changes",
  "publish-update": "An article Mina read gets an update",
  throttle: "Theo goes over the AI cap",
  "ab-sample": "An A/B test collects readers",
};

/** Demo mode only: view the app as different people. */
export async function DemoSwitcher() {
  if (!isDemoMode()) return null;
  const current = await getViewerId();
  const person = PERSONAS.find((p) => p.id === current);
  return (
    <details className="fixed bottom-20 right-3 z-40 md:bottom-4" data-testid="demo-switcher">
      <summary className="cursor-pointer list-none rounded-full border border-border bg-foreground px-4 py-2 text-xs font-semibold text-background shadow-lg">
        Demo: {person?.name ?? "Signed out"}
      </summary>
      <div className="absolute bottom-11 right-0 max-h-[70svh] w-72 overflow-y-auto rounded-xl border border-border bg-card p-2 text-card-foreground shadow-xl">
        <p className="px-2 py-1 text-xs text-muted-foreground">Fake data. Changes are temporary and can reset.</p>
        <form action={switchDemoUser} className="flex flex-col">
          <button name="userId" value="" className="rounded-md px-2 py-2 text-left text-sm hover:bg-muted">
            <span className="font-medium">Signed out</span>
            <span className="block text-xs text-muted-foreground">The marketing page</span>
          </button>
          {PERSONAS.map((p) => (
            <button key={p.id} name="userId" value={p.id} aria-current={p.id === current} className="rounded-md px-2 py-2 text-left text-sm hover:bg-muted aria-[current=true]:bg-muted">
              <span className="font-medium">{p.name}</span>
              <span className="block text-xs text-muted-foreground">{p.hint}</span>
            </button>
          ))}
        </form>
        <form action={runDemoScenario} className="border-t pt-1">
          <p className="px-2 py-1 text-xs text-muted-foreground">Make something happen</p>
          {Object.entries(SCENARIO_LABELS).map(([name, label]) => (
            <button key={name} name="name" value={name} className="block w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted">{label}</button>
          ))}
        </form>
        <form action={resetDemoData}>
          <button className="w-full rounded-md px-2 py-2 text-left text-xs text-muted-foreground underline">Reset demo data</button>
        </form>
      </div>
    </details>
  );
}
