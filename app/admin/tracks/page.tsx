import { updateTrackAccessDuration } from "@/app/admin/tracks/actions";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { mapTrack } from "@/lib/tracks/map-track";

async function saveAccessDuration(trackId: string, formData: FormData) {
  "use server";
  const raw = formData.get("accessDurationDays");
  const days = raw !== null && raw !== "" ? Number(raw) : null;
  await updateTrackAccessDuration(trackId, days);
}

async function setUnlimited(trackId: string) {
  "use server";
  await updateTrackAccessDuration(trackId, null);
}

export default async function AdminTracksPage() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("tracks")
    .select("*")
    .order("title");

  const tracks = (rows ?? []).map(mapTrack);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Tracks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure per-track access windows.
        </p>
      </div>

      <ul className="space-y-4">
        {tracks.map((track) => (
          <li key={track.id} className="rounded-md border p-4">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <p className="font-medium">{track.title}</p>
              <p className="text-sm text-muted-foreground">{track.slug}</p>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  track.isPublished
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {track.isPublished ? "Published" : "Draft"}
              </span>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <form
                action={saveAccessDuration.bind(null, track.id)}
                className="flex flex-wrap items-end gap-3"
              >
                <label className="flex flex-col gap-1 text-sm">
                  Access duration (days)
                  <input
                    type="number"
                    name="accessDurationDays"
                    min={1}
                    defaultValue={track.accessDurationDays ?? ""}
                    placeholder="Unlimited"
                    className="h-9 w-36 rounded-md border border-input bg-background px-2"
                  />
                </label>
                <Button type="submit" size="sm">
                  Save
                </Button>
              </form>

              <form action={setUnlimited.bind(null, track.id)}>
                <Button type="submit" size="sm" variant="outline">
                  Set unlimited
                </Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
