import type { ImpactKind } from '../game/impacts';
import { getSettings } from './settings';

/**
 * Titreşim. Android Chrome gibi tarayıcılarda Vibration API (`navigator.vibrate`).
 * iOS Safari bu API'yi desteklemez; iOS 18+ Safari'de bir dokunuşun içinde
 * "switch" kutusuna tıklamak tek bir hafif tık verir (resmî olmayan yol, Apple
 * değiştirebilir). Gerçek iPhone titreşimi uygulama paketlenince (Capacitor) gelir.
 */

const canVibrate = () => typeof navigator !== 'undefined' && 'vibrate' in navigator;

let iosSwitch: HTMLLabelElement | null = null;

/** iOS: gizli switch kutusu; etiketine tıklamak sistem titreşimini tetikler */
function iosTick(): void {
  if (!iosSwitch) {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;overflow:hidden';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    label.appendChild(input);
    document.body.appendChild(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

const PATTERN: Record<ImpactKind, number> = { cue: 25, ball: 15, cushion: 8 };

/**
 * Vuruş anında, kullanıcının dokunuşu içinde çağrılır (VUR düğmesi).
 * iOS'taki yol yalnızca dokunuş içinde çalıştığı için burada.
 */
export function hapticOnStrike(): void {
  if (!getSettings().vibration) return;
  if (canVibrate()) return; // Vibration API olan cihazlar oynatmada titreşir
  try {
    iosTick();
  } catch {
    // desteklenmiyor: sessizce geç
  }
}

/** Oynatma sırasında çarpma titreşimi (yalnızca Vibration API olan cihazlar) */
export function hapticImpact(kind: ImpactKind, strength: number): void {
  if (!getSettings().vibration || !canVibrate()) return;
  if (kind !== 'cue' && strength < 0.15) return;
  navigator.vibrate(Math.round(PATTERN[kind] * (0.5 + strength / 2)));
}

/** Bu cihazda titreşim var mı (ayar ekranında not için) */
export function vibrationSupport(): 'api' | 'ios' | 'none' {
  if (canVibrate()) return 'api';
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return 'ios';
  return 'none';
}
