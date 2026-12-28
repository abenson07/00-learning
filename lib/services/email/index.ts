import type { Store } from "@/lib/db/store";

/** The stand-in writes to the outbox table and the server log; nothing is delivered. */
export async function sendEmail(store: Store, message: { to: string; subject: string; body: string }, now: Date) {
  await store.insert("email_outbox", [{ ...message, sent_at: now.toISOString() }]);
  console.info(`[email, not delivered] to=${message.to} subject=${message.subject}`);
}
