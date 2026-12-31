import { config } from "../config.js";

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

interface CacheEntry {
  expiresAt: number;
  data: BmkgWeatherInfo;
}

const weatherCache = new Map<string, CacheEntry>();

export function clearBmkgCache(): void {
  weatherCache.clear();
}

export async function getBmkgSummary(
  adm4Code: string,
  fetchImpl: typeof fetch = fetch,
): Promise<BmkgWeatherInfo> {
  const key = adm4Code || "default";
  const now = Date.now();
  const cached = weatherCache.get(key);
  if (cached && now < cached.expiresAt) {
    return { ...cached.data, cached: true };
  }

  let areaName = "Kelurahan Margahayu (Bandung)";
  let weatherDesc = "Berawan (Fallback Lokal)";
  let temperatureC: number | null = 27;
  let humidityPct: number | null = 74;
  let latestEarthquake: BmkgWeatherInfo["latestEarthquake"] = null;
  let liveAvailable = false;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const [weatherRes, quakeRes] = await Promise.allSettled([
        fetchImpl(`https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(adm4Code)}`, {
          signal: controller.signal,
        }),
        fetchImpl("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json", {
          signal: controller.signal,
        }),
      ]);

      if (weatherRes.status === "fulfilled" && weatherRes.value.ok) {
        const json = (await weatherRes.value.json()) as {
          lokasi?: { desa?: string; kecamatan?: string; kotkab?: string };
          data?: Array<{ cuaca?: Array<Array<{ weather_desc?: string; t?: number; hu?: number }>> }>;
        };
        const loc = json.lokasi;
        if (loc?.desa) {
          areaName = [loc.desa, loc.kecamatan, loc.kotkab].filter(Boolean).join(", ");
        }
        const firstSlot = json.data?.[0]?.cuaca?.[0]?.[0];
        if (firstSlot) {
          weatherDesc = firstSlot.weather_desc || weatherDesc;
          temperatureC = typeof firstSlot.t === "number" ? firstSlot.t : temperatureC;
          humidityPct = typeof firstSlot.hu === "number" ? firstSlot.hu : humidityPct;
          liveAvailable = true;
        }
      }

      if (quakeRes.status === "fulfilled" && quakeRes.value.ok) {
        const qJson = (await quakeRes.value.json()) as {
          Infogempa?: {
            gempa?: { DateTime?: string; Magnitude?: string; Wilayah?: string; Potensi?: string };
          };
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
    } finally {
      clearTimeout(timer);
    }
  } catch {
    // Graceful fallback when BMKG API is temporarily unreachable.
  }

  const result: BmkgWeatherInfo = {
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

  weatherCache.set(key, {
    expiresAt: now + config.bmkgCacheTtlMs,
    data: result,
  });

  return result;
}
