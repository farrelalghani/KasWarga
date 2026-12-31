import { expect, test } from "@playwright/test";

const MOCK_SUMMARY = {
  community: {
    id: "c1",
    slug: "rt05-margahayu",
    name: "RT 05 / RW 02 Margahayu, Bandung",
    bmkgAdm4Code: "32.73.22.1001",
  },
  totals: { totalIncome: 2500000, totalExpense: 1070000, balance: 1430000 },
  transactions: [
    {
      id: "tx-1",
      communityId: "c1",
      type: "INCOME",
      category: "Iuran Bulanan",
      amount: 2500000,
      description: "Iuran 50 KK Desember",
      receiptUrl: null,
      reversedOfId: null,
      transactionDate: "2026-12-05",
      createdAt: "2026-12-05T08:00:00.000Z",
    },
  ],
  bmkg: {
    source: "Sumber: BMKG",
    adm4Code: "32.73.22.1001",
    areaName: "Margahayu, Bandung",
    weatherDesc: "Cerah Berawan",
    temperatureC: 27,
    humidityPct: 72,
    latestEarthquake: null,
    fetchedAt: "2026-12-30T10:00:00.000Z",
    cached: true,
    liveAvailable: true,
  },
};

test.describe("KasWarga Terbuka E2E Flows", () => {
  test("public warga portal displays balance, transactions, and BMKG attribution without login", async ({
    page,
  }) => {
    await page.route("**/api/v1/public/*/summary", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_SUMMARY),
      });
    });

    await page.goto("/");
    await expect(page.getByTestId("public-portal")).toBeVisible();
    await expect(page.getByTestId("kas-balance")).toContainText("1.430.000");
    await expect(page.getByTestId("bmkg-widget")).toContainText("Sumber: BMKG");
  });

  test("treasurer logs in via JWT and sees transaction dashboard", async ({ page }) => {
    await page.route("**/api/v1/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          token: "mock-jwt-token",
          community: MOCK_SUMMARY.community,
          email: "bendahara@rt05.id",
        }),
      });
    });
    await page.route("**/api/v1/public/*/summary", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_SUMMARY),
      });
    });

    await page.goto("/bendahara");
    await page.getByRole("button", { name: /Masuk dengan JWT/i }).click();
    await expect(page.getByTestId("treasurer-dashboard")).toBeVisible();
  });
});
