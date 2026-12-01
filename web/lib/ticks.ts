// Round numbers for a chart's value axis.

/** Evenly spaced ticks that cover min..max in steps of 1, 2, 5, 10, 20, 50 and so on: the
 *  smallest such step that needs no more than `atMost` ticks. */
export function roundTicks(min: number, max: number, atMost = 6): number[] {
  // A single value gets room on both sides, so it sits in the middle of the axis.
  if (min === max) return roundTicks(min - 1, max + 1, atMost);
  for (let scale = 1; ; scale *= 10) {
    for (const base of [1, 2, 5]) {
      const step = base * scale;
      const first = Math.floor(min / step) * step;
      const last = Math.ceil(max / step) * step;
      const count = Math.round((last - first) / step) + 1;
      if (count <= atMost) return Array.from({ length: count }, (_, i) => first + i * step);
    }
  }
}
