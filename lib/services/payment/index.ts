export interface PaymentService {
  name: string;
  checkout(input: { totalCents: number; idempotencyKey: string }): Promise<{ receiptId: string }>;
}

/** Only free checkouts succeed, so nothing can be sold by accident through the fake. */
export const fakePayment: PaymentService = {
  name: "fake",
  async checkout({ totalCents, idempotencyKey }) {
    if (totalCents > 0) throw new Error("Payments aren't connected yet, so only free checkouts work.");
    return { receiptId: `fake-${idempotencyKey.slice(0, 8)}` };
  },
};

export const getPayment = (): PaymentService => fakePayment;
