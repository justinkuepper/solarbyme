import { logger } from "../logger";

const BASE_URL = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "solar-portfolio/0.1 (github.com/jkuepper/solar)";

export type LatLng = { lat: number; lng: number };

const cache = new Map<string, LatLng | null>();

function cacheKey(query: string): string {
  return query.toLowerCase().trim();
}

export async function geocode(query: string): Promise<LatLng | null> {
  const key = cacheKey(query);
  if (cache.has(key)) return cache.get(key) ?? null;

  const url = new URL(BASE_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");

  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });

  if (!res.ok) {
    logger.warn({ query, status: res.status }, "geocoder: non-2xx response");
    cache.set(key, null);
    return null;
  }

  const data = (await res.json()) as Array<{ lat: string; lon: string }>;
  if (data.length === 0) {
    cache.set(key, null);
    return null;
  }

  const result = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  cache.set(key, result);
  return result;
}

export function geocodeCity(city: string, state: string): Promise<LatLng | null> {
  return geocode(`${city}, ${state}, USA`);
}
