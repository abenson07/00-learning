import { videoSource } from "@/lib/videos/embed";

export function VideoSlot({ title, url }: { title: string; url: string | null }) {
  const video = videoSource(url);
  if (!video) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-center">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">Video coming soon</p>
      </div>
    );
  }
  return video.kind === "file" ? (
    <video controls className="w-full rounded-xl" src={video.src}><track kind="captions" /></video>
  ) : (
    <iframe title={title} src={video.src} allow="fullscreen; picture-in-picture" className="aspect-video w-full rounded-xl border-0" />
  );
}
