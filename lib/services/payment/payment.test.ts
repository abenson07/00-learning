import { describe, expect, it } from "vitest";

import { fakePayment } from "./index";

describe("fake payment", () => {
  it("takes $0 with a stable receipt and refuses anything more", async () => {
    const a = await fakePayment.checkout({ totalCents: 0, idempotencyKey: "abcdefgh-1" });
    expect(await fakePayment.checkout({ totalCents: 0, idempotencyKey: "abcdefgh-1" })).toEqual(a);
    await expect(fakePayment.checkout({ totalCents: 100, idempotencyKey: "x" })).rejects.toThrow();
  });
});
