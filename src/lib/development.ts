type WardProperties = Record<string, unknown>;
type WardFeature = { properties: WardProperties };
type DevelopmentWeights = { education: number; employment: number; connectivity: number };

const developmentIndicators = [
  "lit_pct_11",
  "lit_f_pct_11",
  "main_wrk_pct_11",
  "marg_wrk_pct_11",
] as const;

function minMaxScores(features: WardFeature[], key: string) {
  const values = features.map((feature) => Number(feature.properties[key]));
  const validValues = values.filter(Number.isFinite);
  const minimum = Math.min(...validValues);
  const maximum = Math.max(...validValues);
  const range = maximum - minimum;

  return values.map((value) => {
    if (!Number.isFinite(value)) return null;
    if (range === 0) return 50;
    return ((value - minimum) / range) * 100;
  });
}

export function addDevelopmentIndex<T extends WardFeature>(features: T[], weights: DevelopmentWeights): (T & { properties: WardProperties })[] {
  if (features.length === 0) return [];

  const scoresByIndicator = Object.fromEntries(
    [...developmentIndicators, "road_den"].map((key) => [key, minMaxScores(features, key)]),
  ) as Record<string, (number | null)[]>;

  return features.map((feature, index) => {
    const education = [scoresByIndicator.lit_pct_11[index], scoresByIndicator.lit_f_pct_11[index]];
    const employment = [scoresByIndicator.main_wrk_pct_11[index], scoresByIndicator.marg_wrk_pct_11[index]];
    if ([...education, ...employment].some((value) => value === null)) {
      return { ...feature, properties: { ...feature.properties, dev_index: null } } as T & { properties: WardProperties };
    }

    const educationScore = (education[0]! + education[1]!) / 2;
    const employmentScore = (employment[0]! + (100 - employment[1]!)) / 2;
    const connectivityScore = scoresByIndicator.road_den[index];
    const connectivityWeight = connectivityScore === null ? 0 : weights.connectivity;
    const totalWeight = weights.education + weights.employment + connectivityWeight;
    const devIndex = totalWeight === 0
      ? 50
      : Math.round((educationScore * weights.education + employmentScore * weights.employment + (connectivityScore ?? 0) * connectivityWeight) / totalWeight);
    return { ...feature, properties: { ...feature.properties, dev_index: devIndex } } as T & { properties: WardProperties };
  });
}

export const developmentIndexDescription =
  "Relative 0–100 score from normalized 2011 literacy, female literacy, main-worker share, inverse marginal-worker share, and road density. Education, employment, and connectivity weights are adjustable; unavailable housing and amenity metrics are excluded.";
