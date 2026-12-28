import Link from "next/link";

import { buyAction } from "@/app/courses/actions";
import { cardClass, LearnerShell, PageHeader } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { formatPrice, listCourses } from "@/lib/courses/queries";
import { findOne } from "@/lib/db/store";
import { requireViewer } from "@/lib/server/context";
import { bundleTotal } from "@/lib/access/bundle";

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ course?: string; receipt?: string; error?: string }> }) {
  const { course, receipt, error } = await searchParams;
  const { store, clock, viewer, flags, config } = await requireViewer("/checkout");

  if (receipt) {
    const purchase = await findOne(store, "purchases", { id: receipt, user_id: viewer.id });
    return (
      <LearnerShell>
        <PageHeader title={purchase ? "You're in" : "Receipt not found"} />
        {purchase && (
          <div className={cardClass}>
            <p className="text-sm">Receipt {purchase.receipt_id}: {formatPrice(purchase.price_cents)}</p>
            <p className="mt-1 text-sm text-muted-foreground">The clock on each course starts when you start it.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {purchase.items.map((slug) => <Button key={slug} asChild variant="outline"><Link href={`/courses/${slug}`}>Open {slug}</Link></Button>)}
            </div>
          </div>
        )}
      </LearnerShell>
    );
  }

  const courses = await listCourses(store, viewer.id, clock.now());
  const buyable = courses.filter((c) => c.state === "none" || c.state === "lapsed");
  const chosen = course ? buyable.filter((c) => c.track.slug === course) : buyable;
  const bundle = !course && flags.multiCourseBundle === true;
  const single = !bundle && chosen.length === 1;
  const { total } = bundleTotal(chosen.map((c) => c.track.price_cents), config.bundleDiscountPercent);

  return (
    <LearnerShell>
      <PageHeader title="Checkout" description="This is a stand-in checkout. No card is asked for." />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      {chosen.length === 0 || (!bundle && !single) ? (
        <p className="text-sm text-muted-foreground">Nothing to buy here. <Link href="/courses" className="underline">See courses</Link></p>
      ) : (
        <form action={buyAction} className={`${cardClass} space-y-3`}>
          <input type="hidden" name="key" value={crypto.randomUUID()} />
          {chosen.map((c) => (
            <label key={c.track.id} className="flex items-center gap-3">
              {bundle ? <input type="checkbox" name="trackId" value={c.track.id} className="size-5" /> : <input type="hidden" name="trackId" value={c.track.id} />}
              <span className="flex-1">{c.track.title}</span>
              <span className="font-medium">{formatPrice(c.track.price_cents)}</span>
            </label>
          ))}
          {bundle && config.bundleDiscountPercent > 0 && <p className="text-sm text-muted-foreground">{config.bundleDiscountPercent}% off two or more.</p>}
          {single && <p className="border-t pt-3 text-right font-semibold">Total {formatPrice(total)}</p>}
          <Button>Confirm</Button>
        </form>
      )}
    </LearnerShell>
  );
}
