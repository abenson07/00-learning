import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy policy · Build School" };

// Stand-in text: a plain draft for Alex to review before launch.
export default function PrivacyPage() {
  return (
    <main className="prose prose-neutral mx-auto max-w-2xl px-4 py-10 dark:prose-invert">
      <p><Link href="/">Build School</Link></p>
      <h1>Privacy policy</h1>
      <p><em>Draft. Not yet reviewed.</em></p>
      <h2>What we keep</h2>
      <p>Your email and name, the courses you buy, your progress, quiz answers, setup choices and reading activity.</p>
      <h2>Questions you ask the AI</h2>
      <p>Alex, who runs Build School, can read the questions you ask the AI and the answers to them.</p>
      <h2>Highlights and notes</h2>
      <p>Your highlights and notes are private. They are never shown to Alex.</p>
      <h2>Outside AI provider</h2>
      <p>To answer a question, your question and the article you are reading are sent to an outside AI provider.</p>
    </main>
  );
}
