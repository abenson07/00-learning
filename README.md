# Build School

A web app where designers learn to build apps: courses, lessons with quizzes, a reader with AI help, an idea-to-course flow and an admin for writing and publishing.

## Look around (no database)

```bash
npm install
npm run dev
```

With no Supabase settings the app runs on fake data. The **Demo** button switches between people (including the admin), sets up situations and resets. Changes live in memory and can reset at any time. Vercel previews work the same way.

## Commands

| Command | What it does |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | Checks |
| `npm run test:db` | Database tests against a test database |
| `npm run review` | Screenshots of every flow and screen, from a running demo server |
| `npm run db:push`, `npm run db:seed` | Apply migrations to, and fill, the test database |
| `npm run scenario -- <name>`, `npm run clock -- +7d` | Set up situations on the test database |

Running it for real: [docs/handoff.md](docs/handoff.md). The plan and its status: [docs/build-plan.json](docs/build-plan.json). Review pictures: `review/flows/index.html`.
