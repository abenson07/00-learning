import { cardClass, PageHeader } from "@/components/layout/learner-shell";

import { inputClass } from "./input-class";

export { inputClass };

export function Field({ label, name, ...props }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input name={name} className={`mt-1 ${inputClass}`} {...props} />
    </label>
  );
}

export function Area({ label, name, rows = 3, ...props }: { label: string; name: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <textarea name={name} rows={rows} className={`mt-1 ${inputClass}`} {...props} />
    </label>
  );
}

/** Hidden fields every admin form sends: where to come back to, plus its ids. */
export function Hidden({ back, ...fields }: { back: string } & Record<string, string | number>) {
  return (
    <>
      {Object.entries({ back, ...fields }).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    </>
  );
}

export type Notice = Promise<{ error?: string; saved?: string }>;

export async function Page({ title, description, notice, children }: { title: string; description?: string; notice?: Notice; children: React.ReactNode }) {
  const { error, saved } = (await notice) ?? {};
  return (
    <>
      <PageHeader title={title} description={description} />
      {error && <p role="alert" className="mb-4 rounded-md border border-destructive p-3 text-sm text-destructive">{error}</p>}
      {saved && !error && <p role="status" className="mb-4 text-sm text-muted-foreground">Saved.</p>}
      <div className="space-y-4">{children}</div>
    </>
  );
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className={`${cardClass} space-y-3`}>
      {title && <h2 className="font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function Table({ head, rows, empty = "Nothing yet." }: { head: string[]; rows: React.ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">{head.map((h, i) => <th key={i} className="py-2 pr-4 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-border/60 align-top last:border-0">{row.map((cell, c) => <td key={c} className="py-2 pr-4">{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const money = (microUsd: number) => `$${(microUsd / 1e6).toFixed(microUsd && microUsd < 10_000 ? 4 : 2)}`;
export const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "never");
