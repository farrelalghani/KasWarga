interface PagesContext {
  request: Request;
  env: Record<string, string | undefined>;
  params: { path?: string | string[] };
}

interface KasTransaction {
  id: string;
  communityId: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  amount: number;
  description: string;
  receiptUrl: string | null;
  reversedOfId: string | null;
  transactionDate: string;
  createdAt: string;
}

interface BmkgWeatherInfo {
  source: string;
  adm4Code: string;
  areaName: string;
  weatherDesc: string;
  temperatureC: number | null;
  humidityPct: number | null;
  latestEarthquake: {
    dateTime: string;
    magnitude: string;
    region: string;
    potential: string;
  } | null;
  fetchedAt: string;
  cached: boolean;
  liveAvailable: boolean;
}

const DEMO_COMMUNITY = {
  id: "c1000000-0000-4000-8000-000000000005",
  slug: "rt05-margahayu",
  name: "RT 05 / RW 02 Margahayu, Bandung",
  bmkgAdm4Code: "32.73.22.1001",
};

const transactions: KasTransaction[] = [
  {
    id: "tx-seed-1",
    communityId: DEMO_COMMUNITY.id,
    type: "INCOME",
    category: "Iuran Bulanan",
    amount: 2_500_000,
    description: "Iuran keamanan & kebersihan 50 KK (Desember 2026)",
    receiptUrl: null,
    reversedOfId: null,
    transactionDate: "2026-12-05",
    createdAt: "2026-12-05T08:00:00.000Z",
  },
  {
    id: "tx-seed-2",
    communityId: DEMO_COMMUNITY.id,
    type: "EXPENSE",
    category: "Kebersihan",
    amount: 650_000,
    description: "Operasional pengangkutan sampah bulanan",
    receiptUrl: null,
    reversedOfId: null,
    transactionDate: "2026-12-10",
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "tx-seed-3",
    communityId: DEMO_COMMUNITY.id,
    type: "EXPENSE",
    category: "Keamanan & Penerangan",
    amount: 420_000,
    description: "Token listrik pos ronda & lampu jalan gang",
    receiptUrl: null,
    reversedOfId: null,
    transactionDate: "2026-12-18",
    createdAt: "2026-12-18T14:00:00.000Z",
  },
];

const bmkgCache = new Map<string, { expiresAt: number; data: BmkgWeatherInfo }>();
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_RECEIPT_BYTES = 1024 * 1024;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return atob(padded);
}

async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
  return `${data}.${base64UrlEncode(sig)}`;
}

async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown> | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expectedSig = base64UrlEncode(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`))),
  );
  if (expectedSig !== sig) return null;
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as Record<string, unknown>;
    if (typeof parsed.exp === "number" && Date.now() / 1000 > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function getBmkgSummary(adm4Code: string): Promise<BmkgWeatherInfo> {
  const cached = bmkgCache.get(adm4Code);
  if (cached && Date.now() < cached.expiresAt) {
    return { ...cached.data, cached: true };
  }

  let areaName = "Kelurahan Margahayu (Bandung)";
  let weatherDesc = "Berawan (Fallback Lokal)";
  let temperatureC: number | null = 27;
  let humidityPct: number | null = 74;
  let latestEarthquake: BmkgWeatherInfo["latestEarthquake"] = null;
  let liveAvailable = false;

  try {
    const [wRes, qRes] = await Promise.allSettled([
      fetch(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(adm4Code)}`, {
        signal: AbortSignal.timeout(4000),
      }),
      fetch("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json", {
        signal: AbortSignal.timeout(4000),
      }),
    ]);

    if (wRes.status === "fulfilled" && wRes.value.ok) {
      const json = (await wRes.value.json()) as {
        lokasi?: { desa?: string; kecamatan?: string; kotkab?: string };
        data?: Array<{ cuaca?: Array<Array<{ weather_desc?: string; t?: number; hu?: number }>> }>;
      };
      if (json.lokasi?.desa) {
        areaName = [json.lokasi.desa, json.lokasi.kecamatan, json.lokasi.kotkab].filter(Boolean).join(", ");
      }
      const firstSlot = json.data?.[0]?.cuaca?.[0]?.[0];
      if (firstSlot) {
        weatherDesc = firstSlot.weather_desc || weatherDesc;
        temperatureC = typeof firstSlot.t === "number" ? firstSlot.t : temperatureC;
        humidityPct = typeof firstSlot.hu === "number" ? firstSlot.hu : humidityPct;
        liveAvailable = true;
      }
    }

    if (qRes.status === "fulfilled" && qRes.value.ok) {
      const qJson = (await qRes.value.json()) as {
        Infogempa?: { gempa?: { DateTime?: string; Magnitude?: string; Wilayah?: string; Potensi?: string } };
      };
      const g = qJson.Infogempa?.gempa;
      if (g?.Magnitude && g?.Wilayah) {
        latestEarthquake = {
          dateTime: g.DateTime || "",
          magnitude: g.Magnitude,
          region: g.Wilayah,
          potential: g.Potensi || "-",
        };
        liveAvailable = true;
      }
    }
  } catch {
    // Graceful fallback when BMKG API is temporarily unreachable
  }

  const info: BmkgWeatherInfo = {
    source: "Sumber: BMKG",
    adm4Code,
    areaName,
    weatherDesc,
    temperatureC,
    humidityPct,
    latestEarthquake,
    fetchedAt: new Date().toISOString(),
    cached: false,
    liveAvailable,
  };
  bmkgCache.set(adm4Code, { expiresAt: Date.now() + 30 * 60_000, data: info });
  return info;
}

function computeTotals() {
  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of transactions) {
    if (tx.type === "INCOME") totalIncome += tx.amount;
    else totalExpense += tx.amount;
  }
  return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  const segments = Array.isArray(params.path) ? params.path : params.path ? [params.path] : [];
  const route = `/${segments.join("/")}`;
  const method = request.method.toUpperCase();
  const jwtSecret = env.JWT_SECRET || "kaswarga-edge-jwt-secret-demo-2027";

  if (method === "GET" && route === "/v1/health") {
    return jsonResponse({ status: "ok", version: "1.0.0", runtime: "cloudflare-pages-functions" });
  }

  const summaryMatch = route.match(/^\/v1\/public\/([^/]+)\/summary$/);
  if (method === "GET" && summaryMatch) {
    const slug = decodeURIComponent(summaryMatch[1]).toLowerCase();
    if (slug !== DEMO_COMMUNITY.slug) {
      return jsonResponse({ detail: "Komunitas RT/RW tidak ditemukan." }, 404);
    }
    const bmkg = await getBmkgSummary(DEMO_COMMUNITY.bmkgAdm4Code);
    const ordered = [...transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return jsonResponse({
      community: DEMO_COMMUNITY,
      totals: computeTotals(),
      transactions: ordered,
      bmkg,
    });
  }

  if (method === "POST" && route === "/v1/auth/login") {
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (email !== "bendahara@rt05.id" || password !== "kaswarga123") {
      return jsonResponse({ detail: "Email atau kata sandi salah." }, 401);
    }
    const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
    const token = await signJwt({ sub: "t1", communityId: DEMO_COMMUNITY.id, email, exp }, jwtSecret);
    return jsonResponse({ token, community: DEMO_COMMUNITY, email });
  }

  if (method === "POST" && route === "/v1/transactions") {
    const authHeader = request.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ detail: "Token bendahara diperlukan." }, 401);
    }
    const claims = await verifyJwt(authHeader.slice(7).trim(), jwtSecret);
    if (!claims) return jsonResponse({ detail: "Token tidak valid atau kedaluwarsa." }, 401);

    const contentType = request.headers.get("Content-Type") || "";
    let type = "INCOME";
    let category = "";
    let amount = 0;
    let description = "";
    let txDate = new Date().toISOString().slice(0, 10);
    let receiptUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      type = String(form.get("type") || "INCOME");
      category = String(form.get("category") || "").trim();
      amount = Math.round(Number(form.get("amount")) || 0);
      description = String(form.get("description") || "").trim();
      txDate = String(form.get("transaction_date") || txDate);
      const file = form.get("receipt");
      if (file instanceof File && file.size > 0) {
        if (!ALLOWED_MIME.has(file.type)) {
          return jsonResponse({ detail: "Format bukti struk wajib berupa JPEG, PNG, atau WebP." }, 400);
        }
        if (file.size > MAX_RECEIPT_BYTES) {
          return jsonResponse({ detail: "Ukuran bukti struk melebihi batas maksimal 1 MB." }, 400);
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (const b of bytes) binary += String.fromCharCode(b);
        receiptUrl = `data:${file.type};base64,${btoa(binary)}`;
      }
    } else {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      type = String(body.type || "INCOME");
      category = String(body.category || "").trim();
      amount = Math.round(Number(body.amount) || 0);
      description = String(body.description || "").trim();
      txDate = String(body.transaction_date || txDate);
    }

    if ((type !== "INCOME" && type !== "EXPENSE") || !category || amount <= 0 || !description) {
      return jsonResponse({ detail: "Data transaksi belum lengkap atau tidak valid." }, 400);
    }
    const created: KasTransaction = {
      id: crypto.randomUUID(),
      communityId: DEMO_COMMUNITY.id,
      type,
      category,
      amount,
      description,
      receiptUrl,
      reversedOfId: null,
      transactionDate: txDate,
      createdAt: new Date().toISOString(),
    };
    transactions.push(created);
    return jsonResponse(created, 201);
  }

  const revMatch = route.match(/^\/v1\/transactions\/([^/]+)\/reverse$/);
  if (method === "POST" && revMatch) {
    const authHeader = request.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ detail: "Token bendahara diperlukan." }, 401);
    }
    const claims = await verifyJwt(authHeader.slice(7).trim(), jwtSecret);
    if (!claims) return jsonResponse({ detail: "Token tidak valid atau kedaluwarsa." }, 401);

    const txId = revMatch[1];
    const original = transactions.find((t) => t.id === txId);
    if (!original) return jsonResponse({ detail: "Transaksi tidak ditemukan." }, 404);
    if (original.reversedOfId || transactions.some((t) => t.reversedOfId === txId)) {
      return jsonResponse({ detail: "Transaksi ini tidak dapat dibalik ulang." }, 400);
    }
    const rev: KasTransaction = {
      id: crypto.randomUUID(),
      communityId: DEMO_COMMUNITY.id,
      type: original.type === "INCOME" ? "EXPENSE" : "INCOME",
      category: `Koreksi: ${original.category}`,
      amount: original.amount,
      description: `[PEMBALIK] ${original.description}`,
      receiptUrl: null,
      reversedOfId: original.id,
      transactionDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString(),
    };
    transactions.push(rev);
    return jsonResponse(rev, 201);
  }

  return jsonResponse({ detail: "Endpoint tidak ditemukan." }, 404);
}
