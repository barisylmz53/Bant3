import { useSyncExternalStore } from 'react';

/** Kullanıcı tercihleri: ses ve titreşim. localStorage'da hatırlanır. */
/** Masa görünümü: ıstaka arkasından 3D, üstten 3D ya da düz 2D */
export type View = 'behind' | 'top' | '2d';
const VIEWS: readonly View[] = ['behind', 'top', '2d'];

export interface Settings {
  readonly sound: boolean;
  readonly vibration: boolean;
  readonly view: View;
}

export const SETTINGS_KEY = 'bant3.settings';
const DEFAULTS: Settings = { sound: true, vibration: true, view: 'behind' };

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULTS;
    const v = JSON.parse(raw) as Partial<Settings>;
    return {
      sound: typeof v.sound === 'boolean' ? v.sound : DEFAULTS.sound,
      vibration: typeof v.vibration === 'boolean' ? v.vibration : DEFAULTS.vibration,
      view: VIEWS.find((x) => x === v.view) ?? DEFAULTS.view,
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
