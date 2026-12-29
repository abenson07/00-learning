/** The 20 flows Alex picked for Project Viewer. Add a screen to the one it belongs in before making another. */

/** ID, name, picture in review/ (desktop unless it says phone), and what leads to the next screen. */
type Screen = [id: string, name: string, src: string, next?: string];
export type ViewerFlow = {
  id: string;
  name: string;
  kind?: "flow" | "variants";
  screens: Screen[];
  /** From, to, label. Without these, each screen leads to the one after it. */
  links?: [from: string, to: string, label?: string][];
};

const f = (flow: string, n: number) => `flows/${flow}/${String(n).padStart(2, "0")}`;
const g = (screen: string) => `gallery/${screen}-desktop`;
const p = (screen: string) => `gallery/${screen}-phone`;

export const AREAS: { group?: string; flows: ViewerFlow[] }[] = [
  {
    flows: [
      { id: "main-flow", name: "Main flow", screens: [
        ["marketing", "Marketing page", f("sign-up-and-setup", 1), "Signs up"],
        ["courses", "Courses", g("courses"), "Buys and starts one"],
        ["dashboard", "Dashboard", g("home"), "Continue"],
        ["lesson", "Lesson", g("courses-slug-lessons-lessonId"), "Take the quiz"],
        ["quiz-passed", "Quiz passed", f("a-lesson-start-to-finish", 5), "Finish lesson"],
        ["lesson-finished", "Lesson finished", f("a-lesson-start-to-finish", 8)],
      ] },
    ],
  },
  {
    group: "Getting in",
    flows: [
      { id: "sign-up", name: "Sign up and set up", screens: [
        ["marketing", "Marketing page", f("sign-up-and-setup", 1), "Sign up"],
        ["sign-up", "Sign up", g("auth-sign-up"), "Sends the form"],
        ["check-email", "Check your email", g("auth-sign-up-success"), "Confirms"],
        ["setup", "Setup, empty", g("setup"), "Picks tools"],
        ["setup-filled", "Setup, filled in", f("sign-up-and-setup", 4), "Save"],
        ["dashboard-empty", "Dashboard, no course", f("sign-up-and-setup", 5)],
      ] },
      { id: "log-in", name: "Log in and account", screens: [
        ["marketing", "Marketing page", f("sign-up-and-setup", 1)],
        ["privacy", "Privacy policy", g("privacy")],
        ["log-in", "Log in", g("auth-login")],
        ["dashboard", "Dashboard", g("home")],
        ["settings", "Settings", g("settings")],
        ["ask-for-link", "Ask for a reset link", g("auth-forgot-password")],
        ["new-password", "New password", g("auth-update-password")],
        ["error", "Something went wrong", g("auth-error")],
      ], links: [
        ["marketing", "log-in", "Sign in"], ["marketing", "privacy", "Privacy policy"],
        ["log-in", "dashboard", "Login"], ["dashboard", "settings", "Settings"],
        ["log-in", "ask-for-link", "Forgot your password?"], ["ask-for-link", "new-password", "Opens the emailed link"], ["ask-for-link", "error", "The link is bad"],
      ] },
    ],
  },
  {
    group: "Buying",
    flows: [
      { id: "buy-a-course", name: "Buy and start a course", screens: [
        ["courses", "Courses", g("courses")],
        ["course", "Course page, not bought", f("buying-a-course", 2)],
        ["checkout", "Checkout", f("buying-a-course", 3)],
        ["receipt", "Receipt", f("buying-a-course", 4)],
        ["started", "Course page, just started", f("buying-a-course", 5)],
        ["in-progress", "Two lessons in", g("courses-slug")],
        ["several", "Checkout, nothing picked", g("checkout")],
        ["several-picked", "Checkout, two picked", f("bundles", 1)],
        ["several-receipt", "Receipt for two", f("bundles", 2)],
        ["several-courses", "Both not started", f("bundles", 3)],
        ["order-dashboard", "Courses in order, on the first", f("bundles", 4)],
        ["order-next", "Second course is up next", f("bundles", 5)],
        ["order-locked", "Second course, still locked", f("bundles", 6)],
      ], links: [
        ["courses", "course", "Picks a course"], ["course", "checkout", "Buy"], ["checkout", "receipt", "Confirm"], ["receipt", "started", "Open, then Start course"], ["started", "in-progress", "Works through lessons"],
        ["courses", "several", "Buy several at once"], ["several", "several-picked", "Picks two"], ["several-picked", "several-receipt", "Confirm"], ["several-receipt", "several-courses", "Back to Courses"],
        ["order-dashboard", "order-next", "Courses"], ["order-next", "order-locked", "Opens the second"],
      ] },
      { id: "access-ends", name: "Access runs out", screens: [
        ["three-days", "Three days left", f("expiry", 1), "Time runs out"],
        ["ended", "Access ended", f("expiry", 3), "Buy again"],
        ["bought-again", "Bought again", f("expiry", 4), "Scrolls down"],
        ["kept", "Finished lessons are kept", f("expiry", 5)],
      ] },
    ],
  },
  {
    group: "Lessons",
    flows: [
      { id: "lesson", name: "Lesson, start to finish", screens: [
        ["read-first", "Read first", g("courses-slug-lessons-lessonId")],
        ["steps", "Steps", f("a-lesson-start-to-finish", 2)],
        ["tabs", "A tab for each tool", f("a-lesson-start-to-finish", 9)],
        ["terminal", "The terminal way", f("a-lesson-start-to-finish", 10)],
        ["criteria", "Acceptance criteria", f("a-lesson-start-to-finish", 3)],
        ["quiz", "Quiz opens", f("a-lesson-start-to-finish", 4)],
        ["passed", "Quiz passed", f("a-lesson-start-to-finish", 5)],
        ["ticked", "Everything ticked", f("a-lesson-start-to-finish", 7)],
        ["finished", "Lesson finished", f("a-lesson-start-to-finish", 8)],
        ["profile", "Badges, once the course is done", g("profile")],
        ["next-course", "A later course", f("proficiency-carry-over", 2)],
        ["refresher", "Known reading is optional", f("proficiency-carry-over", 3)],
      ], links: [
        ["read-first", "steps", "Scrolls down"], ["steps", "criteria", "Scrolls down"], ["steps", "tabs", "Uses two tools"], ["tabs", "terminal", "Learning Git by hand"],
        ["criteria", "quiz", "Take the quiz"], ["quiz", "passed", "Answers each one"], ["passed", "ticked", "Ticks every item"], ["ticked", "finished", "Finish lesson"],
        ["finished", "profile", "Finishes every lesson"], ["profile", "next-course", "Finds another course"], ["next-course", "refresher", "Buys and starts it"],
      ] },
      { id: "wrong-answers", name: "Wrong quiz answers", kind: "variants", screens: [
        ["quiz", "Quiz opens", f("a-lesson-start-to-finish", 4)],
        ["all-off", "All three off", f("quiz-behaviors", 1)],
        ["passage", "Link to the passage", f("quiz-behaviors", 2)],
        ["show-answer", "Show the answer", f("quiz-behaviors", 3)],
        ["retry", "Retry until right", f("quiz-behaviors", 4)],
        ["all-on", "All three on", f("quiz-behaviors", 5)],
      ], links: [["quiz", "all-off"], ["quiz", "passage"], ["quiz", "show-answer"], ["quiz", "retry"], ["quiz", "all-on"]] },
    ],
  },
  {
    group: "Reading",
    flows: [
      { id: "read-an-article", name: "Find and read an article", screens: [
        ["library", "Library", g("library")],
        ["locked", "No course, all locked", f("library", 4)],
        ["search", "Search", f("library", 2)],
        ["read-ahead", "Read ahead on the dashboard", f("library", 3)],
        ["article", "Article", g("articles-id")],
        ["playing", "Listening, paragraph lit up", f("listen-mode", 2)],
        ["resume", "Picks up where it stopped", f("listen-mode", 3)],
        ["read", "Marked as read", f("changed-since-you-read-it", 1)],
        ["badge", "Marked updated in the lesson", f("changed-since-you-read-it", 2)],
        ["banner", "What changed", f("changed-since-you-read-it", 3)],
        ["original", "Database article", f("variants", 1)],
        ["firebase", "Its Firebase version", f("variants", 2)],
      ], links: [
        ["library", "search", "Searches"], ["library", "locked", "Without a course"], ["search", "article", "Opens one"], ["read-ahead", "article", "Opens one"],
        ["article", "playing", "Play"], ["playing", "resume", "Leaves and comes back"],
        ["article", "read", "I've read it"], ["read", "badge", "Alex publishes an update"], ["badge", "banner", "Opens it"],
        ["search", "original", "Opens another"], ["original", "firebase", "For another platform"],
      ] },
      { id: "highlights-and-notes", name: "Highlights and notes", screens: [
        ["notes-before", "My notes", g("notes"), "Opens an article"],
        ["article", "Article", g("articles-id"), "Selects text"],
        ["selected", "Text selected", f("reader", 2), "Add note"],
        ["note", "Highlight with a note", f("reader", 3), "My notes"],
        ["notes-after", "New notes added", f("reader", 7)],
      ] },
      { id: "ask-the-ai", name: "Ask the AI", screens: [
        ["article", "Article", g("articles-id")],
        ["selected", "Text selected", f("reader", 2)],
        ["answer", "The answer", f("reader", 4)],
        ["follow-up", "A follow-up", f("reader", 5)],
        ["off-topic", "Off-topic question turned back", f("reader", 6)],
        ["slowed", "Over the limit, answers slowed", f("throttle", 1)],
      ], links: [
        ["article", "selected", "Selects text"], ["selected", "answer", "Ask"], ["answer", "follow-up", "Asks again"],
        ["article", "off-topic", "Asks about football in the chat"], ["article", "slowed", "Has asked a lot"],
      ] },
    ],
  },
  {
    group: "Idea to plan",
    flows: [
      { id: "idea-to-course", name: "Idea to course", screens: [
        ["blank", "Plan my idea", g("ideas")],
        ["described", "Idea described", f("idea-to-plan", 1)],
        ["size", "Pick a size", f("idea-to-plan", 2)],
        ["pay", "Ready to pay", f("idea-to-plan", 3)],
        ["first-question", "Planning chat, first question", g("ideas-id")],
        ["brief", "The brief", f("idea-to-plan", 4)],
        ["being-reviewed", "Being reviewed", f("idea-to-plan", 5)],
        ["ready", "Ready on the dashboard", f("idea-to-plan", 8)],
        ["plan", "The plan page", f("idea-to-plan", 9)],
        ["waiting", "Bigger idea, waiting for a price", f("idea-to-plan", 10)],
        ["quote", "Alex sends a quote", f("idea-to-plan", 11)],
        ["pay-quote", "The quote", f("idea-to-plan", 12)],
      ], links: [
        ["blank", "described", "Types an idea"], ["described", "size", "Size my idea"], ["size", "pay", "Continue"], ["pay", "first-question", "Confirm and pay"],
        ["first-question", "brief", "Answers"], ["brief", "being-reviewed", "Approve and build"], ["being-reviewed", "ready", "Alex publishes it"], ["ready", "plan", "Opens the plan"],
        ["size", "waiting", "Custom"], ["waiting", "quote", "Alex sets a price"], ["quote", "pay-quote", "Send quote"], ["pay-quote", "first-question", "Confirm and pay"],
      ] },
      { id: "review-an-idea", name: "Alex reviews an idea", screens: [
        ["ideas", "Ideas", g("admin-ideas"), "A new one is paid for"],
        ["new-idea", "New idea to review", f("idea-to-plan", 6), "Review"],
        ["rewritten", "Rewritten from notes", f("idea-to-plan", 7)],
      ] },
    ],
  },
  {
    group: "Admin content",
    flows: [
      { id: "draft-to-approved", name: "Draft to approved", screens: [
        ["admin", "Admin home", g("admin")],
        ["create", "Create", g("admin-create")],
        ["notes", "Notes typed", f("admin-create-and-review", 1)],
        ["new-batch", "New drafts", f("admin-create-and-review", 2)],
        ["review", "Review", g("admin-review")],
        ["batch", "A batch", g("admin-review-batchId")],
        ["draft", "One draft", g("admin-review-batchId-itemId")],
        ["listen", "Read or listen", f("admin-create-and-review", 4)],
        ["line-note", "Note on one line", f("admin-create-and-review", 3)],
        ["batch-note", "Note on everything but one", f("admin-create-and-review", 5)],
        ["round-two", "Round two", f("admin-create-and-review", 6)],
        ["approved", "Approved, not live yet", f("admin-create-and-review", 7)],
      ], links: [
        ["admin", "create", "Create"], ["create", "notes", "Types notes"], ["notes", "new-batch", "Draft it"], ["new-batch", "draft", "Opens a draft"],
        ["admin", "review", "Review"], ["review", "batch", "Opens a batch"], ["batch", "draft", "Opens a draft"],
        ["draft", "listen", "Scrolls down"], ["listen", "line-note", "Add a note here"], ["line-note", "batch-note", "Back to the batch"], ["batch-note", "round-two", "Rewrite from my notes"], ["round-two", "approved", "Approve all"],
      ] },
      { id: "edit-whats-live", name: "Edit what's live", screens: [
        ["list", "Courses and articles", g("admin-courses")],
        ["article-draft", "Article, draft edit", f("publishing-and-versions", 1)],
        ["learner", "Learners still see the old one", f("publishing-and-versions", 2)],
        ["published", "Published", f("publishing-and-versions", 3)],
        ["versions", "Article versions", g("admin-articles-id")],
        ["rolled-back", "Old words published again", f("publishing-and-versions", 5)],
        ["test-early", "Test, too few readers", f("ab-test", 1)],
        ["test-running", "Test, enough to call", f("ab-test", 2)],
        ["test-ended", "Test ended", f("ab-test", 3)],
        ["course", "Course settings", g("admin-courses-slug")],
        ["lesson", "Lesson editor", f("publishing-and-versions", 4)],
      ], links: [
        ["list", "article-draft", "Edit an article"], ["article-draft", "learner", "Before publishing"], ["article-draft", "published", "Approve, then Publish"],
        ["list", "versions", "Opens an article"], ["versions", "rolled-back", "Go back to this"],
        ["list", "test-early", "Tests two versions"], ["test-early", "test-running", "More people read"], ["test-running", "test-ended", "End the test"],
        ["list", "course", "Opens a course"], ["course", "lesson", "Edit a lesson"],
      ] },
      { id: "upkeep", name: "Upkeep", screens: [
        ["clear", "Queues, nothing to update", g("admin-queues")],
        ["changed", "A guide changed", f("guides", 1)],
        ["current", "Marked current", f("guides", 2)],
        ["placeholder", "Video coming soon", f("video-slots", 1)],
        ["address", "Adds the video address", f("video-slots", 2)],
        ["video", "Video on the dashboard", f("video-slots", 3)],
      ], links: [
        ["clear", "changed", "A watched page changes"], ["changed", "current", "Mark current"],
        ["placeholder", "address", "Alex opens Video slots"], ["address", "video", "Save"],
      ] },
    ],
  },
  {
    group: "Admin people",
    flows: [
      { id: "manage-learners", name: "Manage learners", screens: [
        ["learners", "Learners", g("admin-learners")],
        ["courses", "Courses and time left", g("admin-learners-id")],
        ["work", "Work and quizzes", f("student-profile", 3)],
        ["setup", "Setup, purchases and cost", f("student-profile", 4)],
        ["can-see", "What they can see", f("student-profile", 5)],
        ["give-course", "Turn on a course for 42 days", f("buying-a-course", 6)],
      ], links: [
        ["learners", "courses", "Opens one"], ["courses", "work", "Scrolls down"], ["work", "setup", "Scrolls down"], ["setup", "can-see", "Scrolls down"],
        ["learners", "give-course", "Picks people"],
      ] },
      { id: "feature-flags", name: "Feature flags", screens: [
        ["flags", "Flags", g("admin-flags"), "Notebook off, Save"],
        ["saved", "Off for everyone", f("flags", 2), "What a learner gets"],
        ["learner", "My notes is gone", f("flags", 3), "Alex picks two people"],
        ["bulk", "On for two people", f("flags", 4), "Apply"],
        ["expires", "Set for Mina, with an end date", f("flags", 5), "Never expires, Set"],
        ["never", "No end date", f("flags", 6)],
      ] },
      { id: "numbers-and-system", name: "Numbers and system", screens: [
        ["admin", "Admin home", g("admin")],
        ["drop-off", "Course drop-off", g("admin-analytics")],
        ["ai-spend", "AI spend", f("analytics", 2)],
        ["article", "One article", f("analytics", 3)],
        ["lists", "Lists", g("admin-lists")],
        ["levels", "One list", g("admin-lists-name")],
        ["system", "System", g("admin-system")],
        ["clock", "Test clock moved a week", f("expiry", 2)],
      ], links: [
        ["admin", "drop-off", "Analytics"], ["drop-off", "ai-spend", "Scrolls down"], ["ai-spend", "article", "Opens an article"],
        ["admin", "lists", "Lists"], ["lists", "levels", "Levels"], ["admin", "system", "System"], ["system", "clock", "Forward a week"],
      ] },
    ],
  },
  {
    group: "On a phone",
    flows: [
      { id: "phone-account", name: "Phone, account", screens: [
        ["marketing", "Marketing page", "flows/sign-up-and-setup/01-phone"],
        ["sign-up", "Sign up", p("auth-sign-up")],
        ["check-email", "Check your email", p("auth-sign-up-success")],
        ["setup", "Workspace setup", p("setup")],
        ["log-in", "Log in", p("auth-login")],
        ["ask-for-link", "Ask for a reset link", p("auth-forgot-password")],
        ["new-password", "New password", p("auth-update-password")],
        ["error", "Something went wrong", p("auth-error")],
        ["dashboard", "Dashboard", p("home")],
        ["profile", "Profile", p("profile")],
        ["settings", "Settings", p("settings")],
        ["privacy", "Privacy policy", p("privacy")],
      ], links: [
        ["marketing", "sign-up", "Sign up"], ["marketing", "log-in", "Sign in"], ["marketing", "privacy", "Privacy policy"],
        ["sign-up", "check-email", "Sends the form"], ["check-email", "setup", "Confirms"], ["setup", "dashboard", "Save"],
        ["log-in", "dashboard", "Login"], ["log-in", "ask-for-link", "Forgot your password?"], ["ask-for-link", "new-password", "Opens the emailed link"], ["ask-for-link", "error", "The link is bad"],
        ["dashboard", "profile", "Profile"], ["dashboard", "settings", "Settings"],
      ] },
      { id: "phone-learning", name: "Phone, learning", screens: [
        ["courses", "Courses", p("courses")],
        ["checkout", "Checkout", p("checkout")],
        ["course", "Course page", p("courses-slug")],
        ["lesson", "Lesson", p("courses-slug-lessons-lessonId")],
        ["library", "Library", p("library")],
        ["article", "Article", p("articles-id")],
        ["notes", "My notes", p("notes")],
        ["idea", "Plan my idea", p("ideas")],
        ["chat", "Planning chat", p("ideas-id")],
      ], links: [
        ["courses", "checkout", "Buy several at once"], ["checkout", "course", "Confirm, then start"], ["course", "lesson", "Continue"], ["lesson", "article", "Opens the reading"],
        ["library", "article", "Opens one"], ["article", "notes", "Highlights and notes"],
        ["idea", "chat", "Sizes it and pays"],
      ] },
    ],
  },
];
