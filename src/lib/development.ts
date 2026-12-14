type WardProperties = Record<string, unknown>;
type WardFeature = { type: "Feature"; properties: WardProperties; [key: string]: unknown };
type DevelopmentWeights = { education: number; employment: number };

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

export function addDevelopmentIndex(features: WardFeature[], weights: DevelopmentWeights) {
  if (features.length === 0) return [];

  const scoresByIndicator = Object.fromEntries(
    developmentIndicators.map((key) => [key, minMaxScores(features, key)]),
  ) as Record<(typeof developmentIndicators)[number], (number | null)[]>;

  return features.map((feature, index) => {
    const education = [scoresByIndicator.lit_pct_11[index], scoresByIndicator.lit_f_pct_11[index]];
    const employment = [scoresByIndicator.main_wrk_pct_11[index], scoresByIndicator.marg_wrk_pct_11[index]];
    if ([...education, ...employment].some((value) => value === null)) {
      return { ...feature, properties: { ...feature.properties, dev_index: null } };
    }

    const educationScore = (education[0]! + education[1]!) / 2;
    const employmentScore = (employment[0]! + (100 - employment[1]!)) / 2;
    const totalWeight = weights.education + weights.employment;
    const devIndex = totalWeight === 0
      ? 50
      : Math.round((educationScore * weights.education + employmentScore * weights.employment) / totalWeight);
    return { ...feature, properties: { ...feature.properties, dev_index: devIndex } };
  });
}

export const developmentIndexDescription =
  "Relative 0–100 score from normalized 2011 literacy, female literacy, main-worker share, and inverse marginal-worker share. Education and employment weights are adjustable; unavailable housing, amenities, and road-access metrics are excluded.";
