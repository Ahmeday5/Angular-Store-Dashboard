import { prefersReducedMotion } from './reduced-motion';

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

/**
 * Calls `onFrame` with progress from 0 to 1, and returns a function that stops it. With reduced
 * motion it goes straight to the end.
 */
export function tween(duration: number, onFrame: (progress: number) => void): () => void {
  if (prefersReducedMotion()) {
    onFrame(1);
    return () => undefined;
  }
  const start = performance.now();
  let frame = requestAnimationFrame(function step(now) {
    const elapsed = Math.min(1, Math.max(0, (now - start) / duration));
    onFrame(easeOut(elapsed));
    if (elapsed < 1) frame = requestAnimationFrame(step);
  });
  return () => cancelAnimationFrame(frame);
}
