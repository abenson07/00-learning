# Handoff

The app runs end to end on fake data. Nothing has been run against a real Supabase project, a real AI model, or any payment, email or speech service.

## What's a stand-in

- **Text:** articles, quiz questions, AI instructions and level templates start with "Stand-in text".
- **Services:** speech is silent audio, checkout only accepts $0, email is recorded but not sent. The AI is a fake until `OPENROUTER_API_KEY` is set.
- **Prices:** everything is $0. Set them on each course and size tier.
- **Privacy page:** a draft, marked as one. It says Alex can read AI questions and answers, and never highlights or notes.

## Connecting the test database

1. Create a Supabase project just for testing.
2. Set the variables in `.env.example`, with `APP_ENV=test` and `TEST_SUPABASE_PROJECT_REF`.
3. `npm run db:push` applies the migrations in `supabase/migrations`.
4. `npm run db:seed` empties the app's tables and fills them with the fake data. The seeded people can't sign in.
5. Sign up in the app, then in the SQL editor: `update profiles set role = 'admin' where email = '<your email>';`
6. Set `DEMO_MODE=0` on Vercel previews, or they keep showing fake data.

Before a production database: review each migration against what's there, especially `20261228030000_enrollment_write_lock.sql`, which stops learners changing their own access.

## Turning on the AI

Set `OPENROUTER_API_KEY`. Model names, prices and caps are on **Admin > System**. Defaults:

| Setting | Default |
|---|---|
| Main model | `deepseek/deepseek-v4.1-flash` |
| Backups | `qwen/qwen4-35b-a3b`, `z-ai/glm-5.3-flash` |
| Reader cap | $0.10 per 5 hours, $0.50 per week, then 10 an hour |

Test the reader model on real learner questions before learners use it.

## Jobs

Set `CRON_SECRET` on the app. Deploy `supabase/functions/jobs` with `APP_URL` and `CRON_SECRET`, then schedule `?job=access` hourly and `?job=guides` daily.

## Choices left

1. Which models to use (table above).
2. Prices, discounts and the size tiers.
3. The starter project address for the Movie App course.
4. The drafting, reader AI and planning chat instructions (Admin > System) and level templates (Admin > Lists).
5. Privacy wording.
6. Which quiz behaviors to turn on. All three are off.
7. A speech service and an email service, when real audio and mail are wanted.

## Known gaps

- Demo data is per server instance, so on Vercel a change can disappear between clicks.
- The three files on Alex's Mac (`learning-platform-PRD.md`, `-articles.md`, `-reference.md`) were never pushed, so they weren't used.
