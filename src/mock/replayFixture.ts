import type { RunEvent } from '../types/events';

/**
 * Wall-clock delay between two consecutive fixture events.
 * Raw `timestamp` gaps are compressed so a multi-second run replays in ~few seconds
 * while preserving relative pacing (not all events on one tick).
 */
export function delayBeforeNextEvent(current: RunEvent, next: RunEvent): number {
  const delta = next.timestamp - current.timestamp;
  return Math.min(Math.max(Math.floor(delta / 14), 300), 2000);
}
