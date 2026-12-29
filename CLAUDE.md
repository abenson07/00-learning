## Project Viewer
Alex looks at this project in Project Viewer, a desktop app. It shows only what `docs/project.yaml` lists, in the formats in `docs/FORMAT.md`. Nothing else in `docs/` shows.

Read `docs/FORMAT.md` before you make anything for Alex to look at (a flow, screen, plan, list, model or room), before starting a piece of work, and when given an ID like `project/view#object`. It is the same in every project. This project's own rules go here, not there.

## How this project works
- **Views:** Main flow is the learner's path in six screens. There are 20 flows in all, the set Alex picked after 1 was too few and 51 too many. Put a new screen in the flow it belongs to, and ask Alex before adding a flow. Every screen in `review/gallery/` is in at least one. Handoff is `docs/handoff.md`. `docs/build-plan.json` stays the task list, so there is no separate build order.
- **A round:** `npm run lint`, `npm run typecheck` and `npm test` pass, and the pictures of changed screens are redone.
- **Checks:** look at the screen on demo data (`npm run dev` with no Supabase settings) at 390px and 1440px.
- **His part:** service accounts and keys, prices, privacy wording, and real lesson text in place of "Stand-in text".
- **Change or work:** new wording or styling on one screen is a change. A new flow or connecting a real service is work.
- Flow screens are screenshots, by Alex's choice, not live addresses. Flows are listed in `review/viewer-flows.ts`, which points at pictures in `review/`. `npm run viewer` writes `docs/canvas/` and the flow views in `docs/project.yaml` from it, so don't edit those by hand. It keeps where Alex dragged a screen.
- After changing how a screen looks, run `npm run review` against a demo server for the flows it's in (see `review/capture.ts`), then `npm run viewer`.
