import { describe, it } from "vitest";

import { withDb } from "./helpers";

describe("storage", () => {
  it("refuses a learner upload", () =>
    withDb(async (db) => {
      await db.as(await db.createUser());
      await db.refused("insert into storage.objects (bucket_id, name) values ('audio', 'x.mp3')");
    }));
});
