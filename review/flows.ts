/** The review flows in PRD section 13, adjusted for Alex's answers. */
import { movieApp } from "@/supabase/seed/content/movie-app";
import type { Flow, Session } from "./harness";

const lesson = (n: number) => `/courses/movie-tracker/lessons/${movieApp.lessons[n - 1].id}`;

async function setDefault(s: Session, key: string, value: "true" | "false") {
  await s.go("/admin/flags");
  const row = s.page.locator("tr", { has: s.page.locator(`select[aria-label="Default for ${key}"]`) });
  await row.locator("select").selectOption(value);
  await s.press(row.getByRole("button", { name: "Save" }));
}

async function forward(s: Session, label: string, times = 1) {
  await s.go("/admin/system");
  for (let i = 0; i < times; i++) await s.click(label);
}

/** Selects the first words of the first paragraph, the way a drag would. */
async function select(s: Session) {
  await s.page.locator("p[data-block-id], [data-block-id] p").first().scrollIntoViewIfNeeded();
  await s.page.evaluate(() => {
    const block = document.querySelector("[data-block-id]")!;
    const text = document.createTreeWalker(block, NodeFilter.SHOW_TEXT).nextNode()!;
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, Math.min(60, text.textContent!.length));
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
  });
  await s.page.getByRole("toolbar", { name: "Selected text" }).waitFor();
}

async function ask(s: Session, question: string) {
  const box = s.page.getByLabel("Your question").locator("visible=true").last();
  await box.fill(question);
  await box.press("Enter");
  await s.page.waitForTimeout(1500);
}

/** Answers each open question, choosing the choice at `index`. */
async function answer(s: Session, index: number) {
  const sets = s.page.getByRole("dialog").locator("fieldset");
  await sets.first().waitFor();
  for (let i = 0; i < (await sets.count()); i++) {
    const button = sets.nth(i).locator("button").nth(index);
    if (await button.isEnabled()) {
      await button.click();
      await s.page.waitForTimeout(700);
    }
  }
}

const openQuiz = async (s: Session, n: number) => {
  await s.go(lesson(n));
  await s.click(/Take the quiz|Quiz passed/);
};

export const FLOWS: Flow[] = [
  {
    id: "sign-up-and-setup", title: "Sign-up and setup", scenario: "Frankie signs up, sets up their tools and a skill to learn by hand, and lands on an empty dashboard.",
    async run(s) {
      await s.as(null);
      await s.go("/");
      await s.shot("A visitor sees the marketing page with courses and prices.");
      await s.go("/auth/sign-up");
      await s.shot("Sign up. On demo data there's no real account, so the next step switches to Frankie.");
      await s.as("fresh");
      await s.go("/setup");
      await s.shot("Setup asks for level, coding tools, platforms and skills to learn by hand.");
      const boxes = s.page.locator("input[type=checkbox]");
      for (const i of [0, 1]) await boxes.nth(i).check();
      await boxes.last().check();
      await s.shot("Frankie picks two tools and a skill to learn by hand.");
      await s.click("Save");
      await s.go("/");
      await s.shot("The dashboard, with no course yet.");
    },
  },
  {
    id: "buying-a-course", title: "Buying a course", scenario: "Noor buys the Movie App course at $0; Alex can also turn a course on by hand.",
    async run(s) {
      await s.as("new");
      await s.go("/courses");
      await s.shot("The catalog, grouped by level.");
      await s.go("/courses/movie-tracker");
      await s.shot("The course page before buying.");
      await s.click(/^Buy for/, "link");
      await s.shot("A stand-in checkout.");
      await s.click("Confirm");
      await s.shot("A receipt. The clock hasn't started.");
      await s.go("/courses/movie-tracker");
      await s.click("Start course");
      await s.shot("Starting it starts the clock and opens lesson 1.");
      await s.as("admin");
      await s.go("/admin/learners");
      await s.shot("Instead of buying, Alex can pick people and turn a course on for them.", "text=Set something for the people picked");
    },
  },
  {
    id: "bundles", title: "Bundles", scenario: "Noor buys two courses together and each has its own clock; Sol's idea courses open in order.",
    async run(s) {
      await s.as("new");
      await s.go("/checkout");
      for (const box of await s.page.locator("input[name=trackId]").all()) await box.check();
      await s.shot("Two courses picked at once.");
      await s.click("Confirm");
      await s.shot("One receipt, two courses, neither started.");
      await s.go("/courses");
      await s.shot("Each course starts its own clock when Noor starts it.");
      await s.as("sequence");
      await s.go("/");
      await s.shot("Courses split from one idea are sequential. This is the first.");
      await s.go("/courses");
      await s.shot("The second is up next.");
      await s.go("/courses/follow-up");
      await s.shot("It opens when the first is finished.");
    },
  },
  {
    id: "expiry", title: "Expiry", scenario: "Eli has three days left; time moves on, access lapses, and buying again keeps progress.",
    async run(s) {
      await s.as("expiring");
      await s.go("/");
      await s.shot("Days left are shown while the course is running.");
      await s.as("admin");
      await forward(s, "Forward a week");
      await s.shot("On test data Alex can move the clock forward.");
      await s.as("expiring");
      await s.go("/courses/movie-tracker");
      await s.shot("Access has ended. Lessons are locked and progress is saved.");
      await s.click("Buy again", "link");
      await s.click("Confirm");
      await s.go("/courses/movie-tracker");
      await s.shot("Bought again.");
      const start = s.page.getByRole("button", { name: "Start course" });
      if (await start.count()) await s.click("Start course");
      await s.shot("Finished lessons are still finished.", "ol[aria-label=Lessons]");
    },
  },
  {
    id: "a-lesson-start-to-finish", title: "A lesson start to finish", scenario: "Mina works through lesson 3: reading, steps, criteria and the quiz.",
    async run(s) {
      await s.as("midway");
      await s.go(lesson(3));
      await s.shot("Read first.");
      await s.shot("Steps, with directions for the tools Mina uses.", "[id^=step-1]");
      await s.shot("Acceptance criteria, some with a report back.", "text=Acceptance criteria");
      await s.click(/Take the quiz/);
      await s.shot("The quiz opens in a side sheet.");
      await answer(s, 0);
      await s.shot("Answered.");
      await s.page.keyboard.press("Escape");
      await s.go("/courses/movie-tracker");
      await s.shot("The course page shows what's open.", "ol[aria-label=Lessons]");
      await s.go(lesson(3));
      const steps = s.page.getByRole("button", { name: "Mark step done" });
      while (await steps.count()) await s.press(steps.first());
      const criteria = s.page.locator("#criteria button[role=checkbox][aria-checked=false]");
      while (await criteria.count()) {
        const form = s.page.locator("#criteria form", { has: s.page.locator("button[role=checkbox][aria-checked=false]") }).first();
        const report = form.locator("textarea");
        if (await report.count()) await report.fill("Stand-in text: it works on my machine.");
        await s.press(form.locator("button[role=checkbox]"));
      }
      await s.shot("Every item ticked.", "#criteria");
      await s.click("Finish lesson");
      await s.shot("Finished, and the next lesson is open.", "[role=status]");
      await s.as("byhand");
      await s.go(lesson(5));
      await s.shot("Hal uses two tools, so steps have a tab for each.", "[id^=step-1]");
      await s.go(lesson(1));
      await s.page.getByRole("tab", { name: "Terminal" }).first().click();
      await s.shot("Hal is learning Git by hand, so this step also offers the terminal way.", "[id^=step-1]");
    },
  },
  {
    id: "quiz-behaviors", title: "Quiz behaviors", scenario: "Eli fails a quiz with every behavior off, then with each of the three flags, then all together.",
    async run(s) {
      const flags = ["quizPointToPassage", "quizShowAnswer", "quizRetryUntilPass"];
      const rounds: [string, string[]][] = [["All three off: score and retake", []], ["Point to the passage", [flags[0]]], ["Show the answer", [flags[1]]], ["Retry until right", [flags[2]]], ["All three together", flags]];
      for (const [caption, on] of rounds) {
        await s.reset();
        await s.as("admin");
        for (const flag of flags) await setDefault(s, flag, on.includes(flag) ? "true" : "false");
        // Not Mina: a personal flag of theirs always points to the passage.
        await s.as("expiring");
        await openQuiz(s, 5);
        await answer(s, 2);
        await s.shot(caption, "[role=dialog] fieldset");
      }
    },
  },
  {
    id: "reader", title: "Reader", scenario: "Mina highlights, takes a note, asks about a passage, chats about the article and finds it all in My notes.",
    async run(s) {
      await s.as("midway");
      await s.go("/articles/DATA-101");
      await s.shot("An article in the reader.");
      await select(s);
      await s.shot("Selecting text offers Highlight, Add note and Ask.");
      await s.page.getByRole("toolbar").getByRole("button", { name: "Add note" }).click();
      await s.page.getByLabel("Note", { exact: true }).fill("Stand-in text: try this on my app.");
      await s.click("Save note");
      await s.shot("The highlight and its note.", "text=Your highlights and notes");
      await select(s);
      await s.page.getByRole("toolbar").getByRole("button", { name: "Ask" }).click();
      await ask(s, "What does this mean for my app?");
      await s.shot("An answer about the passage.", "text=Ask about this");
      await ask(s, "Can you give an example?");
      await s.shot("A follow up.", "text=Ask about this");
      await s.page.getByText("Chat about this article").click();
      await ask(s, "Who will win the football tonight?");
      await s.shot("Article chat. Off-topic questions are turned back to the article.", "ul[aria-live=polite] >> text=Who will win the football tonight?");
      await s.go("/notes");
      await s.shot("My notes collects highlights, notes and questions.");
    },
  },
  {
    id: "throttle", title: "Throttle", scenario: "Theo is over the usage cap and sees that answers are slowed.",
    async run(s) {
      await s.reset();
      await s.scenario(/Theo goes over/);
      await s.as("throttled");
      await s.go("/articles/DATA-101");
      await s.page.getByText("Chat about this article").click();
      await ask(s, "Explain this article simply");
      await s.shot("The slowed notice.", "text=/answers are slowed/");
    },
  },
  {
    id: "listen-mode", title: "Listen mode", scenario: "Mina listens to an article, changes speed and comes back to where they left off. Audio is a silent stand-in.",
    async run(s) {
      await s.as("midway");
      await s.go("/articles/DATA-101");
      await s.shot("The player.", "[aria-label=Listen]");
      await s.page.getByRole("button", { name: /^(Listen|Play)/ }).first().click();
      await s.page.waitForTimeout(1200);
      await s.shot("Playing, with the current block highlighted.");
      await s.go("/articles/DATA-101");
      await s.shot("Coming back resumes from the same place.");
    },
  },
  {
    id: "library", title: "Library", scenario: "What's unlocked, what's locked and reading ahead, then the same for someone with no active course.",
    async run(s) {
      await s.as("midway");
      await s.go("/library");
      await s.shot("Everything is open for Mina, because reading ahead is on.");
      await s.go("/library?q=data");
      await s.shot("Searching titles.");
      await s.go("/");
      await s.shot("Read ahead on the dashboard.", "#ahead");
      await s.as("new");
      await s.go("/library");
      await s.shot("With no active course.");
    },
  },
  {
    id: "variants", title: "Variants", scenario: "An article about databases points to its Firebase version, which says what it builds on.",
    async run(s) {
      await s.as("completed");
      await s.go("/articles/DATA-103");
      await s.shot("The database article.");
      await s.go("/articles/DATA-103-firebase");
      await s.shot("The Firebase version says what it's derived from.");
    },
  },
  {
    id: "changed-since-you-read-it", title: "Changed since you read it", scenario: "Alex publishes an update with a summary; a past reader sees the marker and banner.",
    async run(s) {
      await s.reset();
      await s.as("midway");
      await s.go("/articles/DATA-101");
      await s.click("I've read it");
      await s.shot("Mina has read the article.", "text=You've read this");
      await s.scenario(/gets an update/);
      await s.go(lesson(3));
      await s.shot("The lesson marks it as updated.", "#read-first");
      await s.go("/articles/DATA-101");
      await s.shot("A banner says what changed.");
    },
  },
  {
    id: "proficiency-carry-over", title: "Proficiency carry-over", scenario: "Cass earned proficiencies in one course; later reading becomes an optional refresher.",
    async run(s) {
      await s.as("completed");
      await s.go("/profile");
      await s.shot("Badges and proficiencies on the profile.");
      await s.go("/courses/follow-up");
      await s.shot("A later course.");
      await s.click(/^Buy for/, "link");
      await s.click("Confirm");
      await s.go("/courses/follow-up");
      await s.click("Start course");
      await s.click("Continue", "link");
      await s.shot("Its lesson marks reading Cass already knows as an optional refresher.", "#read-first");
    },
  },
  {
    id: "guides", title: "Guides", admin: true, scenario: "A watched guide page changes, a queue item appears and Alex marks it current.",
    async run(s) {
      await s.reset();
      await s.scenario(/guide page changes/);
      await s.as("admin");
      await s.go("/admin/queues");
      await s.shot("The change is in the queue, with the steps that rely on it.");
      await s.click("Mark current");
      await s.shot("Marked current.");
    },
  },
  {
    id: "admin-create-and-review", title: "Admin create and review", admin: true, scenario: "Alex drafts from notes, comments on a line, notes the batch, listens, rewrites and approves.",
    async run(s) {
      await s.reset();
      await s.as("admin");
      await s.go("/admin/create");
      await s.page.getByLabel("What should it cover?").fill("Stand-in text: explain what a database row is.");
      await s.shot("Create from text.");
      await s.click("Draft it");
      await s.shot("The drafts land in a batch.");
      const batch = new URL(s.page.url()).pathname;
      await s.page.locator("tr", { hasText: "article" }).locator("a").first().click();
      await s.settle();
      await s.page.getByText("Add a note here").first().click();
      const note = s.page.locator("details[open]", { hasText: "Add a note here" }).first();
      await note.locator("textarea").fill("Stand-in text: shorter.");
      await s.shot("A note on one line.", "details[open] >> text=Add a note here");
      await s.press(note.getByRole("button", { name: "Add note" }));
      await s.shot("Listen to a draft and pin a note to what you're hearing.", "audio");
      await s.go(batch);
      await s.page.getByLabel(/Applies to every item/).fill("Stand-in text: use one example.");
      await s.page.locator("input[name=except]").first().check();
      await s.shot("A batch note with an exception.");
      await s.click("Add note");
      await s.click("Rewrite from my notes");
      await s.shot("A new round, with the notes resolved.");
      await s.click("Approve all");
      await s.shot("Approved. Nothing is live until Publish.");
    },
  },
  {
    id: "publishing-and-versions", title: "Publishing and versions", admin: true, scenario: "Alex edits a live article while learners see the old one, publishes, edits a lesson and rolls back.",
    async run(s) {
      await s.reset();
      await s.as("admin");
      await s.go("/admin/articles/1");
      await s.click("Edit");
      await s.page.locator("table a").first().click();
      await s.settle();
      await s.page.getByLabel("Title").fill("Stand-in text: a clearer title");
      await s.click("Save");
      await s.shot("A draft edit of a live article.");
      const item = new URL(s.page.url()).pathname;
      await s.as("midway");
      await s.go("/articles/1");
      await s.shot("Learners still see the old version.");
      await s.as("admin");
      await s.go(item);
      await s.click("Approve");
      await s.click("Back to the batch", "link");
      await s.click("Publish");
      await s.shot("Published.");
      await s.go("/admin/courses/movie-tracker");
      await s.press(s.page.locator("tr").getByRole("button", { name: "Edit" }).first());
      await s.page.locator("table a").first().click();
      await s.settle();
      await s.shot("A whole lesson can be edited the same way.");
      await s.go("/admin/articles/1");
      await s.click("Go back to this");
      await s.shot("Rolling back publishes the old words as a new version.", "text=Versions");
    },
  },
  {
    id: "ab-test", title: "A/B test", admin: true, scenario: "An article without enough readers, then a test with a sample and a winner.",
    async run(s) {
      await s.reset();
      await s.as("admin");
      await s.go("/admin/articles/3");
      await s.shot("Not enough readers yet.", "text=A/B test");
      await s.scenario(/collects readers/);
      await s.go("/admin/articles/1");
      await s.shot("A running test with readers in each version.", "text=A/B test");
      await s.click("End the test");
      await s.shot("Ending it publishes the winner.");
    },
  },
  {
    id: "student-profile", title: "Student profile", admin: true, scenario: "Everything Alex can see about a learner partway through. Never their highlights or notes.",
    async run(s) {
      await s.as("admin");
      await s.go("/admin/learners");
      await s.shot("The learner list.");
      await s.go("/admin/learners");
      await s.click("Mina Midway", "link");
      await s.shot("Courses and time left.");
      await s.shot("Work, quizzes and report backs.", "h2:has-text('Work')");
      await s.shot("Setup, purchases and AI cost.", "h2:has-text('Setup, purchases')");
      await s.shot("What they can see, and why.", "h2:has-text('What this person can see')");
    },
  },
  {
    id: "analytics", title: "Analytics", admin: true, scenario: "Where learners drop off, which steps are slow and what they ask.",
    async run(s) {
      await s.as("admin");
      await s.go("/admin/analytics");
      await s.shot("Course drop-off and slow steps.");
      await s.shot("AI spend.", "h2:has-text('AI spend')");
      await s.go("/admin/articles/1");
      await s.shot("Per-article readers and question types.");
    },
  },
  {
    id: "flags", title: "Flags", admin: true, scenario: "Change a default, then set one learner's flag with an expiry, never, and in bulk.",
    async run(s) {
      await s.reset();
      await s.as("admin");
      await s.go("/admin/flags");
      await s.shot("Every flag and its default.");
      await setDefault(s, "notebook", "false");
      await s.shot("Notebook turned off for everyone.");
      await s.as("expiring");
      await s.go("/");
      await s.shot("Eli's menu no longer has My notes.");
      await s.as("admin");
      await s.go("/admin/learners");
      await s.page.getByLabel(/^Pick Mina/).check();
      await s.page.getByLabel(/^Pick Eli/).check();
      await s.page.locator("select[name=key]").selectOption("notebook");
      await s.shot("Bulk set for two people, 42 days by default.", "text=Set something for the people picked");
      await s.click("Apply");
      await s.page.waitForURL(/saved=1/);
      await s.click("Mina Midway", "link");
      await s.shot("Mina has a personal value with an expiry.", "h2:has-text('What this person can see')");
      const change = s.page.locator("section", { hasText: "What this person can see" }).locator("form", { has: s.page.locator("select[name=key]") }).locator("visible=true");
      await change.getByLabel("Never expires").check();
      await change.locator("select[name=key]").selectOption("notebook");
      await s.press(change.getByRole("button", { name: "Set" }));
      await s.shot("Extended to never.", "h2:has-text('What this person can see')");
    },
  },
  {
    id: "idea-to-plan", title: "Idea to plan", scenario: "Noor describes an idea, pays, plans it in chat, Alex reviews and it arrives.",
    async run(s) {
      await s.reset();
      await s.as("new");
      await s.go("/ideas");
      await s.page.getByLabel("Your idea").fill("A plant watering reminder app for my flat");
      await s.shot("Describe the idea.");
      await s.click("Size my idea");
      await s.shot("A suggested size.");
      const tiers = s.page.locator("input[name=tier]");
      await tiers.first().check();
      await s.click("Continue");
      await s.page.locator("input[name=offering][value=guided]").check();
      const shared = s.page.locator("input[name=shared]");
      await shared.uncheck();
      await s.shot("Guided offering, not shared. Alex is emailed once (a stand-in that isn't sent).");
      await s.click(/Confirm and pay/);
      for (const message of ["People with a few house plants.", "Remind me when to water.", "On my phone."]) {
        const box = s.page.getByLabel("Your answer");
        if (!(await box.count())) break;
        await box.fill(message);
        await s.click("Send");
      }
      await s.shot("The planning chat and the brief.");
      await s.click("Approve and build");
      await s.page.reload({ waitUntil: "networkidle" });
      await s.shot("Being prepared.");
      const idea = new URL(s.page.url()).pathname;
      await s.as("admin");
      await s.go("/admin/ideas");
      await s.shot("Alex sees it in Ideas.");
      await s.page.locator("table").getByRole("link", { name: "Review" }).first().click();
      await s.page.waitForURL(/admin\/review\/.+/);
      await s.settle();
      await s.page.getByLabel(/Applies to every item/).fill("Stand-in text: keep the steps short.");
      await s.click("Add note");
      await s.click("Rewrite from my notes");
      await s.shot("Comments only, then rewritten.");
      await s.click("Approve all");
      await s.click("Publish");
      await s.as("new");
      await s.go("/");
      await s.shot("The course is ready on the dashboard. The clock starts when Noor does.");
      await s.go(idea);
      await s.shot("The plan page.");
      await s.go("/ideas");
      await s.page.getByLabel("Your idea").fill("A marketplace with bookings, payments and chat");
      await s.click("Size my idea");
      await s.page.locator("input[name=tier]").last().check();
      await s.click("Continue");
      await s.shot("A bigger idea waits for a custom price.");
      await s.as("admin");
      await s.go("/admin/ideas");
      await s.page.getByLabel("Price ($)").first().fill("0");
      await s.shot("Alex sends a quote with a number of courses.");
      await s.click("Send quote");
      await s.as("new");
      await s.go("/ideas");
      await s.page.getByRole("link", { name: /marketplace/ }).click();
      await s.settle();
      await s.shot("The quote, with the first course or all of them.");
    },
  },
  {
    id: "video-slots", title: "Video slots", scenario: "An empty video slot, then Alex adds an address.",
    async run(s) {
      await s.reset();
      await s.as("midway");
      await s.go("/");
      await s.shot("A placeholder.", "text=Video coming soon");
      await s.as("admin");
      await s.go("/admin/lists/video_slots");
      await s.page.locator("summary").first().click();
      await s.page.getByLabel("Video address").first().fill("https://www.youtube.com/watch?v=aqz-KE-bpKQ");
      await s.shot("Alex adds a video address.");
      await s.press(s.page.getByRole("button", { name: "Save" }).first());
      await s.as("midway");
      await s.go("/");
      await s.shot("The video is on the dashboard. The player is blank because the capture machine can't reach YouTube.", "iframe");
    },
  },
];
