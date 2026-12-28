# How this project shows up in Project Viewer

Alex looks at this project in Project Viewer, a desktop app. It reads files in this repo and redraws when you save.

- **It shows only the views listed in `docs/project.yaml`**, plus threads, comments and the build order. It reads only the formats in this file.
- **Anything else is invisible to him.** A folder of notes, a diagram or a list of screens in some other shape shows nothing, however good it is.
- **If another file in this repo describes a different format for the viewer, it is wrong.** Follow this one, and tell Alex about the other.
- The files are the only copy of the data, so make small edits.

To save time, read down to "Finding what an ID means", then only the section for the file you are changing.

## What to make when Alex asks

| He asks for | Make | Section |
| --- | --- | --- |
| "Show me the flow", "map the screens", how the app fits together | One canvas file with a box per screen, and links | Canvases |
| A mockup, a screen, or versions of one | A canvas, with a small HTML file per screen | Canvases |
| A plan, spec or notes | A markdown file | `docs` view |
| What to build, or what is left | The build order | Build order |
| Ideas for later, epics | The backlog | Backlog |
| A part to print, furniture to build | A model file | Models |
| A room | A room file | Rooms |
| The app itself, running | A `browser` view | Project and views |
| Anything else: a tracker, a comparison, a set of bins | A `custom` view | A view just for this project |

1. **Look in `docs/project.yaml` first.** If a view already shows this, change that view's file. Don't make a second one.
2. **Make the cheapest thing that answers him.** For a flow that is one JSON file, written from the code. Don't build the app, start a server or take screenshots unless he asks to see the real screens. If it would take that, ask first.
3. **List it under `views`**, or it doesn't show.
4. **Tell him which view to open**, by name.
5. **If something is blank or broken in the viewer, say so and stop.** Tell him what doesn't show and what you think is wrong. Don't change this project's app to suit the viewer, and don't switch to another way of showing it, such as screenshots, unless he says to. The fix may belong in the viewer.

If `docs/project.yaml` doesn't exist, make it with the one view he needs. Full setup is at the end of this file, for when he asks for it.

## Is it a change, or is it work?

Decide this first, each time Alex asks for something. It is the same whether he asks in chat, pastes an ID or leaves a comment.

| | How to tell | What to do |
| --- | --- | --- |
| **Question** | He wants to know something | Answer. Change nothing. |
| **Change** | He points at something and says what it should be: "move the stroller left", "make this button blue" | Edit that file. No new thread. |
| **Work** | There is a goal, and getting there takes figuring out or a few rounds with him: "make the nursery fit a twin bed" | Find the open thread for that goal, or make one, and follow "Threads". |
| **Later** | An idea he isn't starting yet | Add it to the backlog or the build order. No thread. |

- If you can't tell a change from work, treat it as a change. Start a thread if it grows.
- If a change belongs to a thread that is already open, add a line to that thread's log. Leave its status alone.
- If a comment turns out to be work, make a thread with the comment's spot in `touches`, and name the thread in your response.
- A project can move the line between a change and work in its `CLAUDE.md`.

## Finding what an ID means

Alex pastes IDs like `stork-nest/nursery/version-b#stroller`.

| ID | Means | File |
| --- | --- | --- |
| `project` | The project. It is the repo's folder name, in lowercase with dashes. | `docs/project.yaml` |
| `project/threads/order-crib` | A thread | `docs/threads/order-crib.md` |
| `project/nursery` | A view. Find `nursery` under `views` in `docs/project.yaml`. | that view's `source` |
| `project/nursery/version-b` | What is open in the view: a room version, a page, an epic or a doc | inside `source` |
| `...#stroller` | What Alex selected: an object, element, screen, model part or heading | inside `source` |

A heading's ID is its text in lowercase with dashes: `## Upload list` is `#upload-list`.

## The whole layout

Only `docs/project.yaml` is needed. Add the others when the project has something to put in them.

| File | What it is |
| --- | --- |
| `docs/project.yaml` | Name, category and views |
| `docs/threads/<name>.md` | One goal each |
| `docs/build-order.md` | What to build, in order |
| `docs/backlog/<epic>.md` | Epics, features and stories |
| `docs/comments.json` | Alex's pinned comments |
| `docs/canvas/<name>.json` | Flows, screens and mockups |
| `docs/models/<name>.json` | Things to print or build |
| `docs/rooms/<room>.json`, `docs/rooms/objects.json` | Rooms, and the furniture in them |
| `docs/views/<name>/` | A view made just for this project |

Name files in lowercase with dashes. File names are part of the IDs Alex pastes, so don't rename them later. JSON files can't have comments.

## Project and views: `docs/project.yaml`

`docs/project.yaml`:

```yaml
name: Client portal
category: Midwestern Originals   # the workspace it sits in, in the sidebar
kind: stream                     # finite, ongoing, stream or backlog
description: Where clients see their documents and leave comments.
history: Started in March as a shared folder.   # optional
views:
  - id: prd                      # used in IDs, so don't change it later
    name: PRD
    type: docs
    source: docs/prd.md          # one file, or a folder
    note: What the portal has to do   # optional, one line on the project page
  - id: build-order
    name: Build order
    type: tasks
  - id: documents-page
    name: Documents page
    type: canvas
    source: docs/canvas/documents-page.json
    group: Screens               # optional, views with the same group fold into one folder in the sidebar
  - id: app
    name: App
    type: browser
    url: http://localhost:3000
    command: npm run dev
```

| `kind` | How the project ends |
| --- | --- |
| `finite` | It gets finished |
| `ongoing` | Pieces wrap, the project stays |
| `stream` | New threads keep coming |
| `backlog` | A store of epics to pick up |

| `type` | Shows | Needs |
| --- | --- | --- |
| `docs` | Markdown | `source`: a file or folder |
| `tasks` | The build order | Nothing. `source` defaults to `docs/build-order.md` |
| `tickets` | The backlog | Nothing. It always shows `docs/backlog/` |
| `browser` | A local site | `url`, and `command` to start it |
| `canvas` | Screens and flows | `source`: a file in `docs/canvas/` |
| `model` | Something to print or build | `source`: a file in `docs/models/`, or an STL or GLB |
| `room` | A room in 3D and plan | `source`: a file in `docs/rooms/` |
| `custom` | A view made for this project | `template`, and the `data` files it may use |

- `threads` can't be a view's `id`.
- There are no sub-projects. A piece of a bigger project gets its own view. When it wraps, add `archived: true` to that view. A finished project gets `archived: true` at the top level.

## Threads: `docs/threads/<name>.md`

One file per goal, for work and not for every request.

`docs/threads/documents-not-showing.md`:

```markdown
---
title: Client says documents aren't showing up
status: waiting
touches: [docs/prd.md, documents-page#upload-list]
---

Goal: clients can see every uploaded document on their portal page.

## To-dos
- [ ] Grab the production env variables #easy

## Log
- 2026-12-21: Found the bucket path was wrong; fixed and tested locally.
- 2026-12-21 (Alex): PDFs still don't show.
- 2026-12-22: Added PDFs to the list of allowed types.
```

- `status` is `todo`, `doing`, `waiting` or `done`. Set `doing` when you start.
- **When you finish a round:** add one dated line to the end of `## Log`, update `touches` with the exact spots you changed, then set `status: waiting`. That is how Alex knows you are done.
- Set `done` only when Alex tells you to close the thread.
- `touches` takes file paths, or view IDs without the project name.
- Put quotes around a title that has a colon followed by a space, or ` #`, in it.
- `## To-dos` is only for things Alex has to do himself. Do not track your own steps there, or an agent's. Tags: `#easy`, `#physical`, `#claude`.
- Log lines marked `(Alex)` are his pushback. Read the newest ones first.
- `epic: docs/backlog/<name>.md` links a thread to an epic.
- `archived: true` hides a thread.

## Comments: `docs/comments.json`

Pins Alex leaves on a screen, element or object. The app makes this file with his first one. `anchor` is a full ID, with the project name. Browser comments can also have a `target`, with the page and element he pointed at. On a canvas screen, `target` has the spot he clicked as `x` and `y`, in pixels from the screen's top left, and the layer under it: `selector`, `tag`, `classes`, `component`, `text` and the page's `url`. The comment is about that layer. Without a `target`, it is about the whole screen.

`docs/comments.json`:

```json
{
  "comments": [
    {
      "id": "c1",
      "anchor": "client-portal/documents-page#upload-list",
      "status": "ready for review",
      "items": [
        { "n": 1, "author": "alex", "kind": "note", "text": "Make the button blue", "at": "2026-12-21T15:00:00Z" },
        { "n": 2, "author": "claude", "kind": "response", "text": "Changed the button to blue.", "at": "2026-12-21T15:10:00Z" }
      ]
    }
  ]
}
```

`status` is `submitted`, `queued`, `in progress`, `ready for review` or `done`. Work on comments when Alex asks you to.

1. Take every comment whose status is `submitted` and set it to `queued`.
2. Work one at a time, starting with the lowest `n` among the notes you have not answered. Set that comment to `in progress`.
3. When it is done, add an item with the next free `n` in the whole file, `"author": "claude"` and `"kind": "response"`, saying what you changed.
4. Read the file again. If Alex added a note while you worked, leave the comment as `submitted`. If not, set it to `ready for review`.

Never treat an item with `"kind": "response"` as work. Never set `done`. Only Alex does.

## Canvases: `docs/canvas/<name>.json`

Screens side by side, with arrows between them. This is where a flow, a map of the app or a mockup goes.

**A flow needs only this.** Each screen is drawn as a box with its name and what it `shows`, and the app lays them out by following the links:

`docs/canvas/app-flow.json`:

```json
{
  "name": "App flow",
  "kind": "flow",
  "screens": [
    { "id": "sign-in", "name": "Sign in", "shows": ["Email link", "Error when the link has expired"] },
    { "id": "documents", "name": "Documents", "shows": ["Upload list", "Search", "Empty state"] },
    { "id": "preview", "name": "Preview", "shows": ["The file", "Comments"] },
    { "id": "settings", "name": "Settings", "shows": ["Name", "Email alerts"] }
  ],
  "links": [
    { "from": "sign-in", "to": "documents", "label": "Opens the link" },
    { "from": "documents", "to": "preview", "label": "Opens a file" },
    { "from": "documents", "to": "settings", "label": "Avatar" }
  ]
}
```

Get the screens from the routes in the code or from the PRD. `shows` is up to about five short lines on what matters there. For a big app, make one canvas for the main path and one per area, not one with everything.

**To show what a screen looks like**, give it a `src`. In order of cost:

1. An image or HTML file the repo already has.
2. The screen's address, if Alex already runs the app: `"src": "http://localhost:3000/settings"`. It is blank while the server is off.
3. A small HTML file you write, in `docs/canvas/screens/`. One plain page with its CSS inside, enough to judge the layout.
4. Screenshots of the real app. Only when he asks for them.

Sizes and places are in pixels, and optional: `w` and `h` start at 390 by 700, or 390 by 460 without a `src`, and `x` and `y` follow the links. Alex can drag screens, which saves their `x` and `y`, so leave those alone. `kind` is `screen`, `flow`, `variants` or `components`. `state` labels a variant, such as `error`. An optional `hotspot` on a link, measured inside the first screen, makes that area clickable.

`docs/canvas/documents-page.json`:

```json
{
  "name": "Documents page",
  "kind": "flow",
  "screens": [
    { "id": "upload-list", "name": "Upload list", "x": 0, "y": 0, "w": 390, "h": 700, "src": "docs/canvas/screens/upload-list.html" },
    { "id": "preview", "name": "Preview", "x": 520, "y": 0, "w": 390, "h": 700, "src": "docs/canvas/screens/preview.html" }
  ],
  "links": [
    { "from": "upload-list", "to": "preview", "label": "Open a file", "hotspot": { "x": 20, "y": 120, "w": 350, "h": 56 } }
  ]
}
```

## Build order: `docs/build-order.md`

Checkboxes under `##` headings, in the order to build. Tick each one as you finish it. The project's percentage comes from this list, and there is no percentage without it. A short note can follow a pipe. A task with the same name as a thread shows that thread's status.

`docs/build-order.md`:

```markdown
# Build order

## Documents
- [x] List uploaded files
- [ ] Preview a PDF

## Comments
- [ ] Comment on any element | After the preview works
```

## Backlog: `docs/backlog/<epic>.md`

One file per epic. Each `## Heading` is a feature, and the checkboxes under it are its stories. Tick stories as you finish them. `status` takes the same words as a thread.

`docs/backlog/signup.md`:

```markdown
---
title: Volunteer signup
status: doing
---

Neighbors can sign up for a shift on their own.

## Signup form
- [x] Pick a shift
- [ ] Show an error when a shift is full

## Reminder email
- [ ] Send it the day before
```

## Models: `docs/models/<name>.json`

`parts` have a `type` of `box`, `cylinder` or `file`. A `file` part also has `file`, the path of an STL or GLB. `x` and `y` are the middle of the part, seen from above, and `z` is its underside. `unit` is `in` or `mm`. `buildList` is the materials or cut list. `files` are the STLs to print.

`docs/models/desk.json`:

```json
{
  "name": "Desk",
  "unit": "in",
  "parts": [
    { "id": "top", "type": "box", "x": 0, "y": 0, "z": 28, "w": 60, "d": 28, "h": 1.5, "color": "#c49a6c" },
    { "id": "left-leg", "type": "box", "x": -27, "y": 0, "z": 0, "w": 3, "d": 24, "h": 28 }
  ],
  "buildList": [
    { "qty": 1, "text": "Oak panel", "size": "60 × 28 × 1 1/2", "done": false }
  ],
  "files": []
}
```

## Rooms: `docs/rooms/<room>.json` and `docs/rooms/objects.json`

`docs/rooms/nursery.json`:

```json
{
  "name": "Nursery",
  "ceiling": 96,
  "unconfirmed": ["Ceiling height"],
  "outline": [[0, 0], [144, 0], [144, 132], [0, 132]],
  "walls": [
    { "name": "A", "openings": [{ "id": "window", "type": "window", "offset": 50, "width": 44, "height": 48, "sill": 30 }] },
    { "name": "B", "openings": [] },
    { "name": "C", "openings": [{ "id": "door", "type": "door", "offset": 10, "width": 32, "height": 80, "hinge": "start", "swing": "in" }] },
    { "name": "D", "openings": [] }
  ],
  "finishes": { "walls": "#dfe8dc", "floor": "#c9b08a" },
  "placements": {
    "crib": { "object": "crib", "x": 30, "y": 117, "rot": 180 }
  },
  "versions": [
    { "id": "version-b", "name": "Version B", "placements": { "crib": { "x": 72, "y": 15, "rot": 0 } } }
  ]
}
```

`docs/rooms/objects.json`:

```json
{
  "objects": {
    "crib": { "name": "Crib", "w": 54, "d": 30, "h": 40, "color": "#e8ddc8", "unconfirmed": true },
    "dresser": { "name": "Dresser", "w": 60, "d": 20, "h": 32, "clearance": { "front": 18 } }
  }
}
```

- Inches. `x` goes right and `y` goes down, as on a floor plan. `z` is height off the floor. `x` and `y` are the middle of the object. `rot: 0` means the back is against the top wall.
- `outline` lists corners clockwise. `walls[i]` runs from corner `i` to corner `i + 1`, and its doors and windows sit in its `openings`, with `offset` from the wall's start corner.
- `versions` hold only what differs from the base room: moved or added placements, `{ "removed": true }`, or walls by index, e.g. `"walls": { "2": { "removed": true } }`.
- Mark anything you guessed with `"unconfirmed": true`, on an object, wall or opening. On the room itself it can also be a list of what is unsure.
- To add a real item, look up its size and add it to `objects.json` with `w`, `d` and `h`. `clearance.front` is the room it needs to open. Rugs get `"overlap": false`.
- An object is drawn as a plain box. To make it look real, give it `model` (a GLB or STL path) or `parts`: `{ "t": "box", "x": 0, "y": 10, "z": 4, "w": 18, "d": 24, "h": 14, "c": "#3d4f5c" }`. Only inside `parts`, `y` is height off the floor and `z` goes from back to front. `"t": "cyl"` uses `r` in place of `w` and `d`.
- **Log every move** as one line at the end of `docs/rooms/<room>.moves.claude.jsonl`, so Alex can undo it: `{"at":"<ISO time>","version":"version-b","id":"stroller","before":{"x":40},"after":{"x":60}}`. `version` is `null` for the base room. `before` and `after` are the exact values stored at that placement in the file, or `null` if there was none.

## A view just for this project: `docs/views/<name>/index.html`

List it with `type: custom`, `template: <name>`, and the `data` files it may use:

```yaml
  - id: bins
    name: Bins
    type: custom
    template: bins
    data: [docs/views/bins/bins.json]
```

It is one HTML page with no build step. Load this first, with exactly this path:

```html
<script src="../../../.views/viewer.js"></script>
```

That gives the page `viewer`, its only way to reach files:

- `await viewer.info` has `data` (the paths listed above) and `selection`.
- `await viewer.read(path)` gives a file's text. `await viewer.write(path, text)` saves it.
- `viewer.onChange(fn)` runs when a file changes, so redraw there.
- `viewer.select(id)` sets what Alex's copy button and comments point at. Call it when he clicks something.

`.views/views/` has shared templates. `template: tracker` shows a JSON list as a table with no page to write. To change a shared one for this project only, copy it to `docs/views/<name>/` and fix the script path as above.

Files in `.views/` are shared between projects. Change them only when Alex asks for a change everywhere.

## What is shared and what is this project's own

Copies of this file: `docs/FORMAT.md` is committed, so it is there in any clone. `.views/INSTRUCTIONS.md` is on Alex's Mac only, because git ignores `.views/`.

| | Where | Who changes it |
| --- | --- | --- |
| **The base.** What the app needs to read the project. | This file | Nobody, in a project. It is the same everywhere, and updates replace it. |
| **How this project works.** What suits this kind of work. | `CLAUDE.md`, and `.claude/agents/` if it has agents | You, with Alex. It should differ from other projects. |

**Fixed, because the app or Alex's IDs break without it:** where files go, field names, the status words, how IDs are built, the comment steps, and setting a thread to `waiting` when it is Alex's turn. If something doesn't fit, ask Alex. Don't invent a variation.

**Yours to shape:** which views the project has and what they are called, what a round of work includes, what you check before handing it back, which agents it has, and any views made just for it. A 3D print and a set of app screens should not be run the same way.

If the two disagree, this file wins on formats and `CLAUDE.md` wins on everything else.

## Setting up a project

If `docs/project.yaml` exists, the files are set up already. Do only what is missing from steps 5 to 7.

1. **Look at what is there.** Leave existing docs where they are and point views at them. Don't copy a PRD into a new file.
2. **Write `docs/project.yaml`** from the example in "Project and views". List a view only if its file exists.
3. **Add a thread for each goal that is really open.** Use what the repo and Alex tell you. Don't make up threads, to-dos or tasks to fill the page.
4. **Add `docs/build-order.md`** only if there is an ordered list of things to build. If the repo already has a task list, ask Alex before replacing it. Don't keep two.
5. **Save this file as `docs/FORMAT.md`**, unchanged, and put this in `CLAUDE.md`, or in `AGENTS.md` if that is what Claude reads here, in place of any older note about the viewer:

   ```markdown
   ## Project Viewer
   Alex looks at this project in Project Viewer, a desktop app. It shows only what `docs/project.yaml` lists, in the formats in `docs/FORMAT.md`. Nothing else in `docs/` shows.

   Read `docs/FORMAT.md` before you make anything for Alex to look at (a flow, screen, plan, list, model or room), before starting a piece of work, and when given an ID like `project/view#object`. It is the same in every project. This project's own rules go here, not there.
   ```

6. **Write down how this project works**, as "Making it fit this project" describes.
7. **Check it.** Every `source` and `data` path exists, every view has its own `id`, and the YAML and JSON parse. The app lists files it can't read on the project's page.

## Making it fit this project

Add a `## How this project works` section to `CLAUDE.md`. Work it out from the repo and what Alex has said, keep it under about 20 lines, and show it to him. Keep what `CLAUDE.md` already says. Cover only what is particular to this project:

- **Views:** which one shows which kind of work.
- **A round:** what has to be finished before a thread goes to `waiting`.
- **Checks:** what you look at or run first, so he isn't the one who finds the mistake.
- **His part:** what only he can do here, which becomes his to-dos.
- **Change or work:** examples from this project, if the line isn't obvious.

Starting points, not rules:

| Kind of work | Views | A round is done when | Often his to-do |
| --- | --- | --- | --- |
| 3D printing | `model`, in `mm` | The model file and the STL match, and it fits the printer | Print it and test the fit `#physical` |
| Woodworking | `model`, in `in` | The parts and the `buildList` match | Buy the wood, measure the space `#physical` |
| UX design | `canvas`, `docs` for the brief | Every screen in the flow is updated, with its empty and error states | Pick between variants |
| Software | `browser`, `tasks`, `docs` for the PRD | It runs, the tests pass, and the build order is ticked | Get keys, try it on a real account |
| Rooms | `room` | Nothing blocks a door or drawer, and guesses are marked `unconfirmed` | Measure something `#physical` |
| Backlog | `tickets` | The finished stories are ticked | Choose the next epic |

For a 3D printing project it could be:

```markdown
## How this project works
- Each part is a `model` view in `mm`. Its STL is in `docs/models/`, exported from `cad/`.
- Changing a size is a change. A new part, or a new way of joining two parts, is work.
- Before `waiting`: export the STL again, check it fits a 256 mm bed, and say the wall thickness in the log.
- Alex prints and tests the fit. Add that as a `#physical` to-do.
```

### Agents

Most projects need none: the Claude that Alex is talking to does the work. Add one in `.claude/agents/<name>.md` when a job comes up often and needs its own know-how, such as checking a part can be printed or reviewing a flow for missing states.

```markdown
---
name: print-check
description: Checks that a part can be printed. Use before handing back any change to a model.
tools: Read, Grep, Glob, Bash
---

Check the part you are given against its STL: it fits a 256 mm bed, no wall is under 1.2 mm, and nothing needs supports that could be turned instead. Report what fails and where. Don't edit anything.
```

- An agent file says what that agent knows and does. It points to `docs/FORMAT.md` for formats and never repeats them, because a repeated copy goes out of date.
- **Only the main session writes to `docs/threads/` and `docs/comments.json`.** Agents report back what they did and the exact spots, and the main session logs it and sets the status. Otherwise two of them can overwrite each other.
- Never have two agents edit the same file at once.
