import { MAX_HEALTH, PERFECT_HEAL, PERFECT_WINDOW_MS } from '../constants';

export interface Modifiers {
  launch: number;
  grip: number;
  maxHealth: number;
  preview: number;
  fallDamage: number;
  safeFall: number;
  perfectWindow: number;
  perfectHeal: number;
  crumbleTime: number;
  iceSlide: number;
  windResist: number;
  windPreview: boolean;
}

/**
 * With the gear system gone, modifiers are plain constants: the goat's own
 * traits plus base tuning. One object keeps ClimbScene reading a single
 * source of truth.
 */
export function computeModifiers(): Modifiers {
  return {
    launch: 1,
    grip: 1,
    maxHealth: MAX_HEALTH,
    preview: 1,
    fallDamage: 1,
    safeFall: 0,
    perfectWindow: PERFECT_WINDOW_MS,
    perfectHeal: PERFECT_HEAL,
    crumbleTime: 1,
    iceSlide: 0.65,
    windResist: 0,
    windPreview: false,
  };
}
