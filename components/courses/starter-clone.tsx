import { CopyableCommandBlock } from "@/components/lesson/plan-step-client";
import { cloneCommands } from "@/lib/courses/starter";

export function StarterClone({ url }: { url: string | null }) {
  const commands = cloneCommands(url);
  if (!commands) return null;
  return (
    <section aria-label="Starter project" className="space-y-2">
      <h2 className="font-semibold">Get the starter project</h2>
      <CopyableCommandBlock commandText={commands} />
    </section>
  );
}
