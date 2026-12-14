export function quantileBreaks(values: number[], classCount = 5) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length < 2) return [];

  const breaks: number[] = [];
  for (let index = 1; index < classCount; index += 1) {
    const valueIndex = Math.ceil((index * sorted.length) / classCount) - 1;
    const value = sorted[Math.max(0, Math.min(valueIndex, sorted.length - 1))];
    if (breaks.at(-1) !== value) breaks.push(value);
  }
  return breaks;
}

export function metricValues(features: { properties?: Record<string, unknown> | null }[], property: string) {
  return features.flatMap((feature) => {
    const value = Number(feature.properties?.[property]);
    return Number.isFinite(value) ? [value] : [];
  });
}

export function numericMean(values: number[]) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
