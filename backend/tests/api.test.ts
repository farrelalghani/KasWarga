import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { kasRepo } from "../src/db/repository.js";
import { clearBmkgCache } from "../src/services/bmkg.js";

describe("KasWarga Terbuka API", () => {
  const app = createApp();

  beforeEach(() => {
    kasRepo.seedDemoData();
    clearBmkgCache();
  });

  it("allows unauthenticated public warga summary with BMKG attribution", async () => {
    const res = await request(app).get("/api/v1/public/rt05-margahayu/summary");
    expect(res.status).toBe(200);
    expect(res.body.community.slug).toBe("rt05-margahayu");
    expect(res.body.totals.balance).toBe(1_430_000);
    expect(res.body.bmkg.source).toBe("Sumber: BMKG");
  });

  it("blocks unauthenticated write requests with 401", async () => {
    const res = await request(app).post("/api/v1/transactions").send({
      type: "INCOME",
      category: "Donasi",
      amount: 100000,
      description: "Donasi tidak sah",
      transaction_date: "2026-12-20",
    });
    expect(res.status).toBe(401);
  });

  it("supports treasurer login, valid transaction, upload validation, and immutable reversal", async () => {
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "bendahara@rt05.id", password: "kaswarga123" });
    expect(login.status).toBe(200);
    const token = login.body.token as string;

    // Reject invalid receipt MIME type
    const badFile = await request(app)
      .post("/api/v1/transactions")
      .set("Authorization", `Bearer ${token}`)
      .field("type", "EXPENSE")
      .field("category", "Alat")
      .field("amount", "50000")
      .field("description", "File salah")
      .field("transaction_date", "2026-12-21")
      .attach("receipt", Buffer.from("fake pdf"), {
        filename: "note.pdf",
        contentType: "application/pdf",
      });
    expect(badFile.status).toBe(400);

    // Valid transaction increases balance
    const created = await request(app)
      .post("/api/v1/transactions")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "INCOME",
        category: "Donasi Warga",
        amount: 500_000,
        description: "Sumbangan kerja bakti",
        transaction_date: "2026-12-21",
      });
    expect(created.status).toBe(201);
    const txId = created.body.id as string;

    const afterAdd = await request(app).get("/api/v1/public/rt05-margahayu/summary");
    expect(afterAdd.body.totals.balance).toBe(1_930_000);

    // Reverse transaction immutably
    const reversed = await request(app)
      .post(`/api/v1/transactions/${txId}/reverse`)
      .set("Authorization", `Bearer ${token}`);
    expect(reversed.status).toBe(201);
    expect(reversed.body.reversedOfId).toBe(txId);

    const afterRev = await request(app).get("/api/v1/public/rt05-margahayu/summary");
    expect(afterRev.body.totals.balance).toBe(1_430_000);
  });
});
