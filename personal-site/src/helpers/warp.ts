/** Intro intensity (0 → 1) for normalised time t (0 → 1): slow burn, then a hard ramp. */
export function warpIntensity(t: number): number {
  if (t < 0.3) return (t / 0.3) * 0.15
  if (t < 0.8) {
    const mid = (t - 0.3) / 0.5
    return 0.15 + mid * mid * 0.65
  }
  return Math.min(0.8 + ((t - 0.8) / 0.2) * 0.2, 1)
}
