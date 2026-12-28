import { effect, signal, WritableSignal } from '@angular/core';

/**
 * A list signal saved to localStorage and kept in sync between open tabs.
 * Stored entries that fail `isValid` are dropped. Call it from an injection context, and only
 * in root services: the storage listener lives as long as the page.
 */
export function persistedList<T>(
  key: string,
  isValid: (value: unknown) => value is T,
): WritableSignal<readonly T[]> {
  const parse = (raw: string | null): readonly T[] => {
    try {
      const value: unknown = JSON.parse(raw ?? '[]');
      return Array.isArray(value) ? value.filter(isValid) : [];
    } catch {
      return [];
    }
  };

  const list = signal(parse(read(key)));

  effect(() => {
    const raw = JSON.stringify(list());
    try {
      localStorage.setItem(key, raw);
    } catch {
      // Storage is full or blocked: the list still works until the page closes.
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === key) list.set(parse(event.newValue));
  });

  return list;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
