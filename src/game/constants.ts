export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

/** World pixels per in-game metre. */
export const PPM = 10;

/** Downward acceleration in px / s². */
export const GRAVITY = 2200;

/** Longest drag distance, in design pixels. */
export const MAX_PULL = 260;
/** Drags shorter than this don't launch. */
export const MIN_PULL = 20;
/** Releases faster than this cancel instead of launching (no tap-jumps). */
export const MIN_AIM_HOLD_MS = 50;
/** Speed at full pull. */
export const MAX_LAUNCH_SPEED = 1450;

/** Physics runs at this fixed rate while the world is un-frozen. */
export const FIXED_DT = 1 / 120;

export const MAX_HEALTH = 100;
export const SAFE_FALL_M = 15;
export const PERFECT_WINDOW_MS = 150;
export const PERFECT_HEAL = 5;
/** Each consecutive perfect multiplies launch power by this (1.05^flow). */
export const PERFECT_FLOW_GAIN = 1.05;

/** Fraction of landing momentum an ice ledge keeps as sideways slide. */
export const ICE_SLIDE = 0.65;

export const START_ALTITUDE_M = 10;
export const WORLD_LEFT = 46;
export const WORLD_RIGHT = GAME_WIDTH - 46;

export const START_LEDGE_X = GAME_WIDTH / 2;
export const START_LEDGE_Y = -START_ALTITUDE_M * PPM;
export const START_LEDGE_WIDTH = 330;

export const CAMERA_ANCHOR = 0.62;
