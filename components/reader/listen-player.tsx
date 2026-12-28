"use client";

import { useEffect, useRef, useState } from "react";

import { listenAction } from "@/app/articles/actions";
import { Button } from "@/components/ui/button";

export type Clip = { blockId: string; src: string; seconds: number };
const RATES = [0.75, 1, 1.25, 1.5, 2];

export function ListenPlayer({ slug, title, clips, resume }: { slug: string; title: string; clips: Clip[]; resume: { index: number; seconds: number } }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(resume.index);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const seek = useRef(resume.seconds);
  const wanted = useRef(false);
  const clip = clips[index];

  const go = (to: number) => setIndex(Math.min(Math.max(to, 0), clips.length - 1));
  const play = () => {
    wanted.current = true;
    void audio.current?.play();
  };
  const pause = () => {
    wanted.current = false;
    audio.current?.pause();
  };
  const report = (event: "listen_started" | "listen_paused" | "listen_completed") =>
    void listenAction(slug, event, clip.blockId, audio.current?.currentTime ?? 0).catch(() => {});

  useEffect(() => {
    const el = document.getElementById(clip.blockId);
    if (wanted.current) {
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      void audio.current?.play();
    }
    if (playing) el?.classList.add("bg-sage/40", "rounded");
    return () => el?.classList.remove("bg-sage/40", "rounded");
  }, [clip.blockId, playing]);

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
  }, [rate, index]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Build School" });
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", pause);
    navigator.mediaSession.setActionHandler("previoustrack", () => setIndex((i) => Math.max(i - 1, 0)));
    navigator.mediaSession.setActionHandler("nexttrack", () => setIndex((i) => Math.min(i + 1, clips.length - 1)));
  }, [title, clips.length]);

  return (
    <div role="group" aria-label="Listen" className="sticky bottom-16 z-20 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 shadow-lg md:bottom-2">
      <audio
        ref={audio}
        src={clip.src}
        preload="none"
        onLoadedMetadata={(e) => {
          e.currentTarget.playbackRate = rate;
          if (seek.current) e.currentTarget.currentTime = seek.current;
          seek.current = 0;
        }}
        onPlay={() => {
          setPlaying(true);
          report("listen_started");
        }}
        onPause={(e) => {
          if (!e.currentTarget.ended) {
            setPlaying(false);
            report("listen_paused");
          }
        }}
        onEnded={() => {
          if (index < clips.length - 1) return go(index + 1);
          wanted.current = false;
          setPlaying(false);
          report("listen_completed");
        }}
        onError={() => {
          // A missing clip is skipped.
          if (wanted.current && index < clips.length - 1) go(index + 1);
        }}
      />
      <Button size="sm" variant="ghost" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Back one block">‹</Button>
      <Button size="sm" onClick={playing ? pause : play}>{playing ? "Pause" : "Play"}</Button>
      <Button size="sm" variant="ghost" onClick={() => go(index + 1)} disabled={index === clips.length - 1} aria-label="Forward one block">›</Button>
      <progress className="h-1.5 min-w-20 flex-1" value={index + 1} max={clips.length} aria-label="Progress" />
      <label className="text-xs">
        <span className="sr-only">Speed</span>
        <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded border border-input bg-background p-1">
          {RATES.map((r) => <option key={r} value={r}>{r}x</option>)}
        </select>
      </label>
      <p className="w-full text-[11px] text-muted-foreground">Stand-in audio: silent for now.</p>
    </div>
  );
}
