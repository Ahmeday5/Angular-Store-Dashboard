import { effect, signal, WritableSignal } from '@angular/core';
import { parseJson, readItem, writeItem } from './browser-storage';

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
    const value = parseJson(raw);
    return Array.isArray(value) ? value.filter(isValid) : [];
  };

  const list = signal(parse(readItem(key)));

  effect(() => writeItem(key, JSON.stringify(list())));

  window.addEventListener('storage', (event) => {
    if (event.key === key) list.set(parse(event.newValue));
  });

  return list;
}
