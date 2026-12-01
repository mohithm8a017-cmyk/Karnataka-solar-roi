/** Remembers the form inputs for one calculation so "Edit inputs" can restore them. Light per-tab convenience only. */
export interface SavedInputs {
  mode: "district" | "pincode";
  districtId: string;
  pincode: string;
  gruha: boolean;
  bill: string;
  units: string;
  fyAvg: string;
  roof: string;
  load: string;
  subsidy: boolean;
}

const key = (id: string) => `ksr-inputs-${id}`;

export function saveInputs(id: string, inputs: SavedInputs) {
  try {
    sessionStorage.setItem(key(id), JSON.stringify(inputs));
  } catch {
    /* storage unavailable */
  }
}

export function loadInputs(id: string): SavedInputs | null {
  try {
    const raw = sessionStorage.getItem(key(id));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SavedInputs>;
    if (typeof v.roof !== "string" || typeof v.districtId !== "string") return null;
    return {
      mode: v.mode === "pincode" ? "pincode" : "district",
      districtId: v.districtId,
      pincode: typeof v.pincode === "string" ? v.pincode : "",
      gruha: Boolean(v.gruha),
      bill: typeof v.bill === "string" ? v.bill : "",
      units: typeof v.units === "string" ? v.units : "",
      fyAvg: typeof v.fyAvg === "string" ? v.fyAvg : "",
      roof: v.roof,
      load: typeof v.load === "string" ? v.load : "",
      subsidy: v.subsidy !== false,
    };
  } catch {
    return null;
  }
}
