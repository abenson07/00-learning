"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { reactivateEnrollmentAction } from "@/app/tracks/actions";
import { Button } from "@/components/ui/button";

export function LapsedAccessNotice({
  trackId,
}: {
  trackId: string;
  trackSlug: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-lg flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Access expired</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Your access to this track has expired. Reactivate to pick up right where
        you left off.
      </p>
      <Button
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            await reactivateEnrollmentAction(trackId);
            router.refresh();
          });
        }}
      >
        {isPending ? "Reactivating…" : "Reactivate"}
      </Button>
    </div>
  );
}
