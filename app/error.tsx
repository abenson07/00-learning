"use client";

import { Button } from "@/components/ui/button";

export default function ErrorScreen({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">Your work is saved. Try loading this again.</p>
      <Button className="mt-4" onClick={reset}>Retry</Button>
    </main>
  );
}
