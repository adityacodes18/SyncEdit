/**
 * Converts a shorthand duration string (e.g. "15m", "7d", "1h", "30s") to milliseconds.
 * Supports s (seconds), m (minutes), h (hours), d (days). Falls back to treating
 * a plain numeric string as milliseconds.
 */
const UNIT_TO_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export default function ms(duration: string): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(duration.trim());
  if (!match) {
    const numeric = Number(duration);
    if (Number.isNaN(numeric)) {
      throw new Error(`Invalid duration string: ${duration}`);
    }
    return numeric;
  }
  const [, value, unit] = match;
  return Number(value) * UNIT_TO_MS[unit];
}
