/** The small flows Alex sees in Project Viewer. Keep each to one task, about 2 to 6 screens. */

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
      { id: "sign-up", name: "Sign up", screens: [
        ["marketing", "Marketing page", f("sign-up-and-setup", 1), "Sign up"],
        ["sign-up", "Sign up", g("auth-sign-up"), "Sends the form"],
        ["check-email", "Check your email", g("auth-sign-up-success")],
      ] },
      { id: "log-in", name: "Log in", screens: [
        ["log-in", "Log in", g("auth-login")],
        ["dashboard", "Dashboard", g("home")],
        ["error", "Something went wrong", g("auth-error")],
      ], links: [["log-in", "dashboard", "Login"], ["log-in", "error", "A bad email link"]] },
      { id: "reset-password", name: "Reset a password", screens: [
        ["log-in", "Log in", g("auth-login"), "Forgot your password?"],
        ["ask-for-link", "Ask for a reset link", g("auth-forgot-password"), "Opens the emailed link"],
        ["new-password", "New password", g("auth-update-password")],
      ] },
      { id: "workspace-setup", name: "Workspace setup", screens: [
        ["empty", "Setup, empty", g("setup"), "Picks tools"],
        ["filled", "Setup, filled in", f("sign-up-and-setup", 4), "Save"],
        ["dashboard-empty", "Dashboard, no course", f("sign-up-and-setup", 5)],
      ] },
      { id: "settings-privacy", name: "Settings and privacy", screens: [
        ["dashboard", "Dashboard", g("home")],
        ["settings", "Settings", g("settings")],
        ["marketing", "Marketing page", f("sign-up-and-setup", 1)],
        ["privacy", "Privacy policy", g("privacy")],
      ], links: [["dashboard", "settings", "Settings"], ["marketing", "privacy", "Privacy policy"]] },
    ],
  },
  {
    group: "Buying",
    flows: [
      { id: "buy-a-course", name: "Buy a course", screens: [
        ["courses", "Courses", g("courses"), "Picks a course"],
        ["course", "Course page, not bought", f("buying-a-course", 2), "Buy"],
        ["checkout", "Checkout", f("buying-a-course", 3), "Confirm"],
        ["receipt", "Receipt", f("buying-a-course", 4)],
      ] },
      { id: "start-a-course", name: "Start a course", screens: [
        ["receipt", "Receipt", f("buying-a-course", 4), "Open, then Start course"],
        ["started", "Course page, just started", f("buying-a-course", 5), "Works through lessons"],
        ["in-progress", "Course page, two lessons in", g("courses-slug")],
      ] },
      { id: "buy-several", name: "Buy several courses", screens: [
        ["empty", "Checkout, nothing picked", g("checkout"), "Picks two"],
        ["picked", "Checkout, two picked", f("bundles", 1), "Confirm"],
        ["receipt", "Receipt for two", f("bundles", 2), "Back to Courses"],
        ["not-started", "Both not started", f("bundles", 3)],
      ] },
      { id: "courses-in-order", name: "Courses in order", screens: [
        ["dashboard", "Dashboard, first course", f("bundles", 4), "Courses"],
        ["up-next", "Second course is up next", f("bundles", 5), "Opens the second"],
        ["queued", "Second course, still locked", f("bundles", 6)],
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
      { id: "do-a-lesson", name: "Do a lesson", screens: [
        ["read-first", "Read first", g("courses-slug-lessons-lessonId"), "Scrolls down"],
        ["steps", "Steps", f("a-lesson-start-to-finish", 2), "Scrolls down"],
        ["criteria", "Acceptance criteria", f("a-lesson-start-to-finish", 3)],
      ] },
      { id: "pass-the-quiz", name: "Pass the quiz", screens: [
        ["quiz", "Quiz opens", f("a-lesson-start-to-finish", 4), "Answers each one"],
        ["passed", "Passed", f("a-lesson-start-to-finish", 5)],
      ] },
      { id: "wrong-answers", name: "Wrong quiz answers", kind: "variants", screens: [
        ["quiz", "Quiz opens", f("a-lesson-start-to-finish", 4)],
        ["all-off", "All three off", f("quiz-behaviors", 1)],
        ["passage", "Link to the passage", f("quiz-behaviors", 2)],
        ["show-answer", "Show the answer", f("quiz-behaviors", 3)],
        ["retry", "Retry until right", f("quiz-behaviors", 4)],
        ["all-on", "All three on", f("quiz-behaviors", 5)],
      ], links: [["quiz", "all-off"], ["quiz", "passage"], ["quiz", "show-answer"], ["quiz", "retry"], ["quiz", "all-on"]] },
      { id: "finish-a-lesson", name: "Finish a lesson", screens: [
        ["ticked", "Everything ticked", f("a-lesson-start-to-finish", 7), "Finish lesson"],
        ["finished", "Lesson finished", f("a-lesson-start-to-finish", 8)],
      ] },
      { id: "tools-and-terminal", name: "Directions for each tool", screens: [
        ["tabs", "A tab for each tool", f("a-lesson-start-to-finish", 9), "Learning Git by hand"],
        ["terminal", "The terminal way", f("a-lesson-start-to-finish", 10)],
      ] },
      { id: "badges", name: "Badges and refreshers", screens: [
        ["profile", "Profile with badges", g("profile"), "Finds another course"],
        ["next-course", "A later course", f("proficiency-carry-over", 2), "Buys and starts it"],
        ["refresher", "Known reading is optional", f("proficiency-carry-over", 3)],
      ] },
    ],
  },
  {
    group: "Reading",
    flows: [
      { id: "highlight-and-note", name: "Highlight and add a note", screens: [
        ["article", "Article", g("articles-id"), "Selects text"],
        ["selected", "Text selected", f("reader", 2), "Add note"],
        ["note", "Highlight with a note", f("reader", 3)],
      ] },
      { id: "my-notes", name: "My notes", screens: [
        ["before", "My notes", g("notes"), "Marks up another article"],
        ["after", "New notes added", f("reader", 7)],
      ] },
      { id: "ask-about-a-passage", name: "Ask about a passage", screens: [
        ["selected", "Text selected", f("reader", 2), "Ask"],
        ["answer", "The answer", f("reader", 4), "Asks again"],
        ["follow-up", "A follow-up", f("reader", 5)],
      ] },
      { id: "article-chat", name: "Chat about an article", screens: [
        ["article", "Article", g("articles-id")],
        ["off-topic", "Off-topic question turned back", f("reader", 6)],
        ["slowed", "Over the limit, answers slowed", f("throttle", 1)],
      ], links: [["article", "off-topic", "Asks about football"], ["article", "slowed", "Has asked a lot"]] },
      { id: "listen", name: "Listen to an article", screens: [
        ["player", "The player", f("listen-mode", 1), "Play"],
        ["playing", "Playing, paragraph lit up", f("listen-mode", 2), "Leaves and comes back"],
        ["resume", "Picks up where it stopped", f("listen-mode", 3)],
      ] },
      { id: "find-an-article", name: "Find an article", screens: [
        ["library", "Library", g("library")],
        ["search", "Search", f("library", 2)],
        ["read-ahead", "Read ahead on the dashboard", f("library", 3)],
        ["locked", "No course, all locked", f("library", 4)],
        ["article", "Article", g("articles-id")],
      ], links: [["library", "search", "Searches"], ["search", "article", "Opens one"], ["read-ahead", "article", "Opens one"], ["library", "locked", "Without a course"]] },
      { id: "article-updated", name: "An article changes", screens: [
        ["read", "Read it", f("changed-since-you-read-it", 1), "Alex publishes an update"],
        ["badge", "Marked updated in the lesson", f("changed-since-you-read-it", 2), "Opens it"],
        ["banner", "What changed", f("changed-since-you-read-it", 3)],
      ] },
      { id: "platform-version", name: "Article for another platform", screens: [
        ["original", "Database article", f("variants", 1), "Its Firebase version"],
        ["firebase", "Firebase version", f("variants", 2)],
      ] },
    ],
  },
  {
    group: "Idea to plan",
    flows: [
      { id: "describe-an-idea", name: "Describe and pay", screens: [
        ["blank", "Plan my idea", g("ideas"), "Types an idea"],
        ["described", "Idea described", f("idea-to-plan", 1), "Size my idea"],
        ["size", "Pick a size", f("idea-to-plan", 2), "Continue"],
        ["pay", "Ready to pay", f("idea-to-plan", 3)],
      ] },
      { id: "planning-chat", name: "Planning chat", screens: [
        ["first-question", "First question", g("ideas-id"), "Answers"],
        ["brief", "The brief", f("idea-to-plan", 4), "Approve and build"],
        ["being-reviewed", "Being reviewed", f("idea-to-plan", 5)],
      ] },
      { id: "idea-ready", name: "The course is ready", screens: [
        ["dashboard", "Ready on the dashboard", f("idea-to-plan", 8), "Opens the plan"],
        ["plan", "The plan page", f("idea-to-plan", 9)],
      ] },
      { id: "custom-price", name: "A bigger idea", screens: [
        ["waiting", "Waiting for a price", f("idea-to-plan", 10), "Alex gets it"],
        ["quote", "Alex sends a quote", f("idea-to-plan", 11), "Send quote"],
        ["pay", "The quote", f("idea-to-plan", 12)],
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
      { id: "draft-something", name: "Draft something new", screens: [
        ["admin", "Admin home", g("admin"), "Create"],
        ["create", "Create", g("admin-create"), "Types notes"],
        ["notes", "Notes typed", f("admin-create-and-review", 1), "Draft it"],
        ["batch", "Drafts to review", f("admin-create-and-review", 2)],
      ] },
      { id: "review-a-draft", name: "Review one draft", screens: [
        ["review", "Review", g("admin-review"), "Opens a batch"],
        ["batch", "A batch", g("admin-review-batchId"), "Opens a draft"],
        ["draft", "The draft", g("admin-review-batchId-itemId"), "Scrolls down"],
        ["listen", "Read or listen", f("admin-create-and-review", 4), "Add a note here"],
        ["line-note", "Note on one line", f("admin-create-and-review", 3)],
      ] },
      { id: "rewrite-and-approve", name: "Rewrite and approve", screens: [
        ["batch-note", "Note on everything but one", f("admin-create-and-review", 5), "Rewrite from my notes"],
        ["round-two", "Round two", f("admin-create-and-review", 6), "Approve all"],
        ["approved", "Approved, not live yet", f("admin-create-and-review", 7)],
      ] },
      { id: "edit-an-article", name: "Edit a live article", screens: [
        ["list", "Courses and articles", g("admin-courses"), "Edit"],
        ["draft", "Draft edit", f("publishing-and-versions", 1), "Approve, then Publish"],
        ["learner", "Learners still see the old one", f("publishing-and-versions", 2)],
        ["published", "Published", f("publishing-and-versions", 3)],
      ], links: [["list", "draft", "Edit"], ["draft", "learner", "Before publishing"], ["draft", "published", "Approve, then Publish"]] },
      { id: "undo-a-change", name: "Go back a version", screens: [
        ["versions", "Article versions", g("admin-articles-id"), "Go back to this"],
        ["rolled-back", "Old words published again", f("publishing-and-versions", 5)],
      ] },
      { id: "edit-a-course", name: "Edit a course or lesson", screens: [
        ["list", "Courses and articles", g("admin-courses"), "Opens a course"],
        ["course", "Course settings", g("admin-courses-slug"), "Edit a lesson"],
        ["lesson", "Lesson editor", f("publishing-and-versions", 4)],
      ] },
      { id: "test-two-versions", name: "Test two versions", screens: [
        ["too-few", "Too few readers", f("ab-test", 1), "More people read"],
        ["running", "Enough to call", f("ab-test", 2), "End the test"],
        ["ended", "Test ended", f("ab-test", 3)],
      ] },
      { id: "guide-changes", name: "A guide changes", screens: [
        ["clear", "Nothing to update", g("admin-queues"), "A watched page changes"],
        ["changed", "In the queue", f("guides", 1), "Mark current"],
        ["current", "Marked current", f("guides", 2)],
      ] },
      { id: "add-a-video", name: "Add a video", screens: [
        ["placeholder", "Video coming soon", f("video-slots", 1), "Alex opens Video slots"],
        ["address", "Adds the address", f("video-slots", 2), "Save"],
        ["video", "On the dashboard", f("video-slots", 3)],
      ] },
    ],
  },
  {
    group: "Admin people",
    flows: [
      { id: "look-up-a-learner", name: "Look up a learner", screens: [
        ["learners", "Learners", g("admin-learners"), "Opens one"],
        ["courses", "Courses and time left", g("admin-learners-id"), "Scrolls down"],
        ["work", "Work and quizzes", f("student-profile", 3), "Scrolls down"],
        ["setup", "Setup, purchases and cost", f("student-profile", 4), "Scrolls down"],
        ["can-see", "What they can see", f("student-profile", 5)],
      ] },
      { id: "give-a-course", name: "Turn on a course for someone", screens: [
        ["learners", "Learners", g("admin-learners"), "Picks people"],
        ["set", "Course, on, for 42 days", f("buying-a-course", 6)],
      ] },
      { id: "flag-for-everyone", name: "Turn a feature off", screens: [
        ["flags", "Flags", g("admin-flags"), "Notebook off, Save"],
        ["saved", "Off for everyone", f("flags", 2), "What a learner gets"],
        ["learner", "My notes is gone", f("flags", 3)],
      ] },
      { id: "flag-for-one-person", name: "Turn a feature on for some", screens: [
        ["bulk", "Set for two people", f("flags", 4), "Apply"],
        ["expires", "Set for Mina, with an end date", f("flags", 5), "Never expires, Set"],
        ["never", "No end date", f("flags", 6)],
      ] },
      { id: "read-the-numbers", name: "Read the numbers", screens: [
        ["drop-off", "Course drop-off", g("admin-analytics"), "Scrolls down"],
        ["ai-spend", "AI spend", f("analytics", 2), "Opens an article"],
        ["article", "One article", f("analytics", 3)],
      ] },
      { id: "lists-and-system", name: "Lists and system", screens: [
        ["admin", "Admin home", g("admin")],
        ["lists", "Lists", g("admin-lists")],
        ["levels", "One list", g("admin-lists-name")],
        ["system", "System", g("admin-system")],
        ["clock", "Test clock moved a week", f("expiry", 2)],
      ], links: [["admin", "lists", "Lists"], ["lists", "levels", "Levels"], ["admin", "system", "System"], ["system", "clock", "Forward a week"]] },
    ],
  },
  {
    group: "On a phone",
    flows: [
      { id: "phone-sign-up", name: "Phone, sign up", screens: [
        ["sign-up", "Sign up", p("auth-sign-up"), "Sends the form"],
        ["check-email", "Check your email", p("auth-sign-up-success"), "Confirms"],
        ["setup", "Workspace setup", p("setup")],
      ] },
      { id: "phone-log-in", name: "Phone, log in", screens: [
        ["log-in", "Log in", p("auth-login")],
        ["dashboard", "Dashboard", p("home")],
        ["ask-for-link", "Ask for a reset link", p("auth-forgot-password")],
        ["new-password", "New password", p("auth-update-password")],
        ["error", "Something went wrong", p("auth-error")],
      ], links: [["log-in", "dashboard", "Login"], ["log-in", "ask-for-link", "Forgot your password?"], ["ask-for-link", "new-password", "Opens the emailed link"], ["ask-for-link", "error", "A bad email link"]] },
      { id: "phone-buy", name: "Phone, courses", screens: [
        ["courses", "Courses", p("courses")],
        ["checkout", "Checkout", p("checkout")],
        ["course", "Course page", p("courses-slug")],
        ["lesson", "Lesson", p("courses-slug-lessons-lessonId")],
      ], links: [["courses", "checkout", "Buy several at once"], ["checkout", "course", "Confirm, then start"], ["course", "lesson", "Continue"]] },
      { id: "phone-read", name: "Phone, reading", screens: [
        ["library", "Library", p("library"), "Opens one"],
        ["article", "Article", p("articles-id"), "Highlights and notes"],
        ["notes", "My notes", p("notes")],
      ] },
      { id: "phone-idea", name: "Phone, idea to plan", screens: [
        ["idea", "Plan my idea", p("ideas"), "Sizes it and pays"],
        ["chat", "Planning chat", p("ideas-id")],
      ] },
      { id: "phone-account", name: "Phone, account", screens: [
        ["dashboard", "Dashboard", p("home")],
        ["profile", "Profile", p("profile")],
        ["settings", "Settings", p("settings")],
        ["privacy", "Privacy policy", p("privacy")],
      ], links: [["dashboard", "profile", "Profile"], ["dashboard", "settings", "Settings"]] },
    ],
  },
];
