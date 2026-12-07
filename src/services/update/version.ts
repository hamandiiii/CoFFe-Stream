export const normalizeVersion = (value: string): number[] =>
  value
    .trim()
    .replace(/^v/i, '')
    .split(/[.-]/)
    .map((part) => Number(part.replace(/\D.*$/, '')))
    .filter((part) => Number.isFinite(part));

export const compareVersions = (left: string, right: string): number => {
  const a = normalizeVersion(left);
  const b = normalizeVersion(right);
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const delta = (a[index] || 0) - (b[index] || 0);
    if (delta !== 0) return delta > 0 ? 1 : -1;
  }
  return 0;
};
