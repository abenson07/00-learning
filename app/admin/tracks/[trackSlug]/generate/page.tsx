import { notFound } from "next/navigation";

import { generateBatchAction } from "./actions";
import { Button } from "@/components/ui/button";
import { fetchTrackBySlug } from "@/lib/tracks/fetch-tracks";

interface Props {
  params: Promise<{ trackSlug: string }>;
}

export default async function GenerateBatchPage({ params }: Props) {
  const { trackSlug } = await params;
  const track = await fetchTrackBySlug(trackSlug);
  if (!track) notFound();

  const action = generateBatchAction.bind(null, track.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Generate Content Batch</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track: <span className="font-medium">{track.title}</span>
        </p>
      </div>

      <form action={action} className="space-y-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Topic Brief
          <textarea
            name="topicBrief"
            rows={8}
            required
            placeholder="Describe the topic, learning objectives, and any constraints for the generated content…"
            className="rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </label>

        <Button type="submit">Generate</Button>
      </form>
    </div>
  );
}
