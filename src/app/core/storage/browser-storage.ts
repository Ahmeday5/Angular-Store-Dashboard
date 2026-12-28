/** Reads and writes that never throw: storage can be full, or blocked by the browser. */
export function readItem(key: string, storage: () => Storage = () => localStorage): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

/** A `null` value removes the key. */
export function writeItem(
  key: string,
  value: string | null,
  storage: () => Storage = () => localStorage,
): void {
  try {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, value);
  } catch {
    // The setting still applies until the page closes.
  }
}

/** Returns undefined when the text is missing or is not valid JSON. */
export function parseJson(raw: string | null): unknown {
  try {
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}
