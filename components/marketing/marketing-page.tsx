import Link from "next/link";

import { cardClass } from "@/components/layout/learner-shell";
import { Button } from "@/components/ui/button";
import { accessLabel, formatPrice, type Course } from "@/lib/courses/queries";
import type { Row } from "@/lib/db/types";

// Stand-in text: the copy on this page is a draft for Alex to edit.
const HOW = [
  ["Read", "Each lesson starts with a few short articles."],
  ["Build", "Follow the steps in Claude Code, Cursor or the terminal."],
  ["Check", "Tick the acceptance criteria, pass a short quiz, move on."],
];

export function MarketingPage({ levels, courses, ideaToPlan }: { levels: Row<"levels">[]; courses: Course[]; ideaToPlan: boolean }) {
  return (
    <div className="mx-auto min-h-svh w-full max-w-5xl px-4 pb-24 md:px-8">
      <header className="flex items-center justify-between py-5">
        <span className="text-lg font-semibold tracking-tight">Build School</span>
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm"><Link href="/auth/login">Sign in</Link></Button>
          <Button asChild size="sm"><Link href="/auth/sign-up">Sign up</Link></Button>
        </div>
      </header>
      <section className="py-10 md:py-16">
        <p className="text-sm font-medium text-muted-foreground">Designer&apos;s Dev School</p>
        <h1 className="mt-2 max-w-2xl text-balance text-4xl font-semibold tracking-tight md:text-5xl">From a design file to an app that runs.</h1>
        <p className="mt-4 max-w-xl text-pretty text-muted-foreground">Learn to build with AI coding tools by building something real, one lesson at a time.</p>
        <Button asChild size="lg" className="mt-6"><Link href="/auth/sign-up">Sign up</Link></Button>
      </section>
      <section aria-labelledby="how" className="py-6">
        <h2 id="how" className="text-xl font-semibold">Crit to Commit</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {HOW.map(([title, text]) => (
            <div key={title} className={cardClass}>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="courses" className="py-6">
        <h2 id="courses" className="text-xl font-semibold">Courses and prices</h2>
        {levels.map((level) => {
          const list = courses.filter((c) => c.track.level_id === level.id);
          return (
            <div key={level.id} className="mt-5">
              <h3 className="font-medium">{level.name}</h3>
              <p className="text-sm text-muted-foreground">{level.description}</p>
              {list.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No course for this level yet.</p>
              ) : (
                <ul className="mt-3 grid gap-3 md:grid-cols-2">
                  {list.map((c) => (
                    <li key={c.track.id} className={cardClass}>
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="font-semibold">{c.track.title}</h4>
                        <span className="text-sm font-semibold">{formatPrice(c.track.price_cents)}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{c.track.summary}</p>
                      <p className="mt-2 text-xs text-muted-foreground">{[`${c.lessons.length} lessons`, accessLabel(c.track.access_duration_days)].filter(Boolean).join(" · ")}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </section>
      {ideaToPlan && (
        <section aria-labelledby="idea" className={`${cardClass} mt-6`}>
          <h2 id="idea" className="text-xl font-semibold">Bring your own idea</h2>
          <p className="mt-1 text-sm text-muted-foreground">Describe the app you want to make and get a course plan built around it.</p>
          <Button asChild variant="outline" className="mt-4"><Link href="/auth/sign-up">Start with an idea</Link></Button>
        </section>
      )}
      <footer className="mt-12 border-t pt-5 text-sm text-muted-foreground">
        <Link href="/privacy" className="underline">Privacy policy</Link>
      </footer>
    </div>
  );
}
