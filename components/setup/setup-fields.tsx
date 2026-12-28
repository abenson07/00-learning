import { findOne } from "@/lib/db/store";
import type { Signed } from "@/lib/server/context";

const box = "flex min-h-11 items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm has-[:checked]:border-foreground";

export async function SetupFields({ store, viewer, flags }: Signed) {
  const [setup, levels, products, skills] = await Promise.all([
    findOne(store, "learner_setup", { user_id: viewer.id }),
    store.find("levels", { orderBy: "position" }),
    store.find("products", { orderBy: "name" }),
    store.find("proficiencies", { where: { learnable_by_hand: true } }),
  ]);
  const group = (legend: string, hint: string, children: React.ReactNode) => (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <p className="mb-2 text-sm text-muted-foreground">{hint}</p>
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
  const picks = (name: string, items: { id: string; name: string }[], on: string[], type = "checkbox") =>
    items.map((item) => (
      <label key={item.id} className={box}>
        <input type={type} name={name} value={item.id} defaultChecked={on.includes(item.id)} className="size-4" />
        {item.name}
      </label>
    ));
  return (
    <>
      {group("Your level", "Where are you starting from?", picks("level", levels, setup?.level_id ? [setup.level_id] : [], "radio"))}
      {group("Coding tools", "Pick all you use.", (
        <>
          {picks("tool", products.filter((p) => p.kind === "coding_tool"), setup?.coding_tool_ids ?? [])}
          <label className={box}>
            <input type="checkbox" name="other" defaultChecked={Boolean(setup?.other_tool_name)} className="size-4" />
            Other
            <input name="otherName" aria-label="Name of your other tool" defaultValue={setup?.other_tool_name ?? ""} className="min-w-0 flex-1 rounded border border-input bg-background px-2 py-1" />
          </label>
        </>
      ))}
      {group("Platforms", "Where your app lives.", picks("platform", products.filter((p) => p.kind === "platform"), setup?.platform_ids ?? []))}
      {flags.learnByHand === true && group("Learn by hand", "Optional. Steps show the command-line way for these.", picks("byHand", skills, setup?.learn_by_hand_proficiency_ids ?? []))}
    </>
  );
}
