import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">We couldn&apos;t find that</h1>
      <p className="mt-2 text-sm text-muted-foreground">It may have moved, or it isn&apos;t yours to see.</p>
      <Button asChild className="mt-4"><Link href="/">Go home</Link></Button>
    </main>
  );
}
