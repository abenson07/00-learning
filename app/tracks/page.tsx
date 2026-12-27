import { MainAppShell } from "@/components/layout/main-app-shell";
import { TrackCard } from "@/components/tracks/track-card";
import { fetchPublishedTracks } from "@/lib/tracks/fetch-tracks";

export default async function TracksPage() {
  const tracks = await fetchPublishedTracks();

  return (
    <MainAppShell>
      <main className="mx-auto min-h-svh w-full max-w-7xl p-4 md:p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tracks
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Structured learning paths to guide your progress.
          </p>
        </div>

        {tracks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No tracks are available yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track) => (
              <TrackCard key={track.id} track={track} />
            ))}
          </div>
        )}
      </main>
    </MainAppShell>
  );
}
