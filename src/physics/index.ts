/**
 * Fizik motorunun tek açık API'si.
 * Bu katman DOM, React veya Canvas kullanmaz (eslint.config.js ile zorlanır)
 * ve Node'da headless çalışabilir. Birimler SI. Model: docs/PHYSICS.md.
 */
export type { BallState, MotionPhase } from './ball';
export { MATCH_TABLE, type TableSpec } from './table';
export { DEFAULT_PARAMS, INERTIA_FACTOR, type PhysicsParams } from './params';
export {
  advance,
  contactVelocity,
  phaseOf,
  rollDuration,
  slideDuration,
  spinDuration,
} from './motion';
export { MAX_TIP_OFFSET, NATURAL_ROLL_HEIGHT, strike, validateShot, type Shot } from './cue';
export { cushionNormal, resolveBallBall, resolveCushion, type Cushion } from './collision';
export {
  DEFAULT_DT,
  isStopped,
  simulate,
  step,
  validateWorld,
  type StepResult,
  type SimulateOptions,
  type SimulationEvent,
  type SimulationResult,
  type WorldState,
} from './simulate';
export * from './vec';
