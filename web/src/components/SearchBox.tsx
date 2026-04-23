import { useState, type FormEvent } from "react";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

export type GeocodeResult = { lng: number; lat: number; label: string };

async function geocode(query: string): Promise<GeocodeResult | null> {
  const url = new URL(NOMINATIM_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");

  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  if (data.length === 0) return null;
  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    label: data[0].display_name,
  };
}

export function SearchBox({ onResult }: { onResult: (r: GeocodeResult) => void }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await geocode(query.trim());
      if (!result) {
        setError("No match found");
        return;
      }
      onResult(result);
    } catch {
      setError("Search failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="search-box" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Search a city, state, or address…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={busy}
      />
      <button type="submit" disabled={busy || !query.trim()}>
        {busy ? "…" : "Go"}
      </button>
      {error && <span className="search-error">{error}</span>}
    </form>
  );
}
