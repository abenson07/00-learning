export type Video = { kind: "iframe" | "file"; src: string };

/** YouTube, Vimeo and direct https video files only. */
export function videoSource(url: string | null): Video | null {
  if (!url) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\./, "");
  const youtube = host === "youtu.be" ? u.pathname.slice(1) : host === "youtube.com" ? u.searchParams.get("v") : null;
  if (youtube && /^[\w-]{6,20}$/.test(youtube)) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${youtube}` };
  const vimeo = host === "vimeo.com" ? /^\/(\d+)$/.exec(u.pathname)?.[1] : null;
  if (vimeo) return { kind: "iframe", src: `https://player.vimeo.com/video/${vimeo}` };
  return /\.(mp4|webm|ogg)$/i.test(u.pathname) ? { kind: "file", src: u.href } : null;
}
