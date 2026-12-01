import type { District } from "./api";

/** Query synonyms from the product spec; the API's own spelling_aliases are also searched. */
const QUERY_SYNONYMS: Record<string, string> = {
  bangalore: "bengaluru",
  mysore: "mysuru",
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

export function districtHaystack(d: District): string {
  return norm(`${d.district_name} ${d.spelling_aliases ?? ""} ${d.district_id.replace(/_/g, " ")} ${d.discom} ${d.climate_zone}`);
}

export function matchDistricts(list: District[], query: string): District[] {
  const q = norm(query);
  if (!q) return list;
  const terms = q.split(" ").flatMap((t) => (QUERY_SYNONYMS[t] ? [t, QUERY_SYNONYMS[t]] : [t]));
  // A term and its synonym are alternatives: require every *original* token to match itself or its synonym.
  const originals = q.split(" ");
  return list.filter((d) => {
    const hay = districtHaystack(d);
    return originals.every((t) => hay.includes(t) || (QUERY_SYNONYMS[t] ? hay.includes(QUERY_SYNONYMS[t]) : false));
  }).sort((a, b) => {
    const an = norm(a.district_name).startsWith(terms[0]) ? 0 : 1;
    const bn = norm(b.district_name).startsWith(terms[0]) ? 0 : 1;
    return an - bn || a.district_name.localeCompare(b.district_name);
  });
}

export const sortDistricts = (list: District[]): District[] =>
  [...list].sort((a, b) => a.district_name.localeCompare(b.district_name));
