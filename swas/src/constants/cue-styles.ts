export const CUE_STYLES = [
  { id: 'bloom', name: 'Bloom', description: 'Six petals fill and open with each inhale.' },
  { id: 'tide', name: 'Tide', description: 'Soft layers rise on the inhale and recede on the exhale.' },
  { id: 'orbit', name: 'Orbit', description: 'A luminous center and its satellites move apart and together.' },
  { id: 'ripple', name: 'Ripple', description: 'Rings spread outward and return to a quiet center.' },
  { id: 'lantern', name: 'Lantern', description: 'A warm shape grows brighter and taller, then settles.' },
  { id: 'canopy', name: 'Canopy', description: 'Leaves unfurl on the inhale and fold back on the exhale.' },
] as const;

export type CueStyleId = (typeof CUE_STYLES)[number]['id'];

export function isCueStyle(value: unknown): value is CueStyleId {
  return CUE_STYLES.some(({ id }) => id === value);
}

export function getCueStyle(value: unknown, fallback: CueStyleId): CueStyleId {
  const key = Array.isArray(value) ? value[0] : value;
  return isCueStyle(key) ? key : fallback;
}
