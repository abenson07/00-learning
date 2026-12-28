import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("jobs endpoint", () => {
  it("refuses a wrong secret", async () => {
    process.env.CRON_SECRET = "right";
    const response = await GET(new NextRequest("http://x.test/api/jobs/guides", { headers: { authorization: "Bearer wrong" } }));
    expect(response.status).toBe(401);
    delete process.env.CRON_SECRET;
  });
});
