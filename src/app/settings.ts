import { useSyncExternalStore } from 'react';

/** Kullanıcı tercihleri: ses ve titreşim. localStorage'da hatırlanır. */
export interface Settings {
  readonly sound: boolean;
  readonly vibration: boolean;
}

export const SETTINGS_KEY = 'bant3.settings';
const DEFAULTS: Settings = { sound: true, vibration: true };

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      sound: typeof v.sound === 'boolean' ? v.sound : DEFAULTS.sound,
      vibration: typeof v.vibration === 'boolean' ? v.vibration : DEFAULTS.vibration,
    };
  } catch {
    return DEFAULTS;
  }
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  current ??= load();
  return current;
}

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...getSettings(), ...patch };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(current));
  } catch {
    // kaydedilemezse yalnızca bu oturumda geçerli
  }
  listeners.forEach((l) => {
    l();
  });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings);
}
