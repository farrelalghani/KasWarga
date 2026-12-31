export interface Community {
  id: string;
  slug: string;
  name: string;
  bmkgAdm4Code: string;
}

export interface KasTransaction {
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

export interface BmkgWeatherInfo {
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

export interface PublicSummaryResponse {
  community: Community;
  totals: { totalIncome: number; totalExpense: number; balance: number };
  transactions: KasTransaction[];
  bmkg: BmkgWeatherInfo;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8081").replace(/\/+$/, "");

export async function fetchPublicSummary(slug = "rt05-margahayu"): Promise<PublicSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/v1/public/${encodeURIComponent(slug)}/summary`);
  if (!res.ok) throw new Error("Gagal memuat laporan kas warga.");
  return (await res.json()) as PublicSummaryResponse;
}

export async function loginTreasurer(email: string, password: string): Promise<{
  token: string;
  community: Community;
  email: string;
}> {
  const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail || "Login gagal.");
  }
  return (await res.json()) as { token: string; community: Community; email: string };
}

export async function postTransaction(token: string, formData: FormData): Promise<KasTransaction> {
  const res = await fetch(`${API_BASE}/api/v1/transactions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail || "Gagal mencatat transaksi.");
  }
  return (await res.json()) as KasTransaction;
}

export async function reverseTransaction(token: string, txId: string): Promise<KasTransaction> {
  const res = await fetch(`${API_BASE}/api/v1/transactions/${txId}/reverse`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail || "Gagal membalik transaksi.");
  }
  return (await res.json()) as KasTransaction;
}
