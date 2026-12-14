export type MetricGroupId = "demographics" | "housing" | "assets" | "amenities";

export type MetricDefinition = {
  key: string;
  label: string;
  group: MetricGroupId;
  groupLabel: string;
  unit: "people/km²" | "per 1,000 people" | "%" | "ratio" | "km/km²" | "km" | "index points";
  available: boolean;
  decimals: number;
};

const availableDemographics = true;

export const metricGroups: { id: MetricGroupId; label: string }[] = [
  { id: "demographics", label: "2011 Demographics" },
  { id: "housing", label: "Housing Conditions" },
  { id: "assets", label: "Household Assets" },
  { id: "amenities", label: "Basic Amenities" },
];

export const metrics: MetricDefinition[] = [
  { key: "pop_den_11", label: "Population density", group: "demographics", groupLabel: "2011 Demographics", unit: "people/km²", available: availableDemographics, decimals: 0 },
  { key: "sex_ratio_11", label: "Sex ratio", group: "demographics", groupLabel: "2011 Demographics", unit: "ratio", available: availableDemographics, decimals: 0 },
  { key: "lit_pct_11", label: "Literacy", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 1 },
  { key: "lit_f_pct_11", label: "Female literacy", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 1 },
  { key: "main_wrk_pct_11", label: "Main workers", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 1 },
  { key: "marg_wrk_pct_11", label: "Marginal workers", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 1 },
  { key: "sc_pct_11", label: "Scheduled Caste population", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 1 },
  { key: "st_pct_11", label: "Scheduled Tribe population", group: "demographics", groupLabel: "2011 Demographics", unit: "%", available: availableDemographics, decimals: 2 },

  { key: "good_res_pct", label: "Good condition residences", group: "housing", groupLabel: "Housing Conditions", unit: "%", available: false, decimals: 1 },
  { key: "two_room_pct", label: "Two-room homes", group: "housing", groupLabel: "Housing Conditions", unit: "%", available: false, decimals: 1 },
  { key: "own_house_pct", label: "Owner-occupied homes", group: "housing", groupLabel: "Housing Conditions", unit: "%", available: false, decimals: 1 },
  { key: "perm_house_pct", label: "Permanent houses", group: "housing", groupLabel: "Housing Conditions", unit: "%", available: false, decimals: 1 },
  { key: "rent_house_pct", label: "Rented houses", group: "housing", groupLabel: "Housing Conditions", unit: "%", available: false, decimals: 1 },

  { key: "radio_pct", label: "Radio ownership", group: "assets", groupLabel: "Household Assets", unit: "%", available: false, decimals: 1 },
  { key: "tv_pct", label: "Television ownership", group: "assets", groupLabel: "Household Assets", unit: "%", available: false, decimals: 1 },
  { key: "mobile_pct", label: "Mobile phone ownership", group: "assets", groupLabel: "Household Assets", unit: "%", available: false, decimals: 1 },
  { key: "bicycle_pct", label: "Bicycle ownership", group: "assets", groupLabel: "Household Assets", unit: "%", available: false, decimals: 1 },
  { key: "scooter_pct", label: "Scooter / motorcycle ownership", group: "assets", groupLabel: "Household Assets", unit: "%", available: false, decimals: 1 },

  { key: "safe_water_pct", label: "Safe drinking water", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
  { key: "elec_pct", label: "Electricity access", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
  { key: "closed_drain_pct", label: "Closed drainage", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
  { key: "bathroom_pct", label: "Bathroom access", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
  { key: "kitchen_pct", label: "Kitchen access", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
  { key: "banking_pct", label: "Banking access", group: "amenities", groupLabel: "Basic Amenities", unit: "%", available: false, decimals: 1 },
];

export const defaultMetricKey = "pop_den_11";

export const developmentIndexMetric = {
  key: "dev_index",
  label: "Development index",
  unit: "index points",
  available: true,
  decimals: 0,
} as const;

export const roadDensityMetric = {
  key: "road_den",
  label: "Road density",
  unit: "km/km²",
  available: true,
  decimals: 2,
} as const;

export const roadLengthMetric = {
  key: "road_len_km",
  label: "Road length",
  unit: "km",
  available: true,
  decimals: 2,
} as const;

export function getMetric(key: string) {
  return metrics.find((metric) => metric.key === key) ?? metrics[0];
}

export function formatMetricValue(value: number | null | undefined, metric: Pick<MetricDefinition, "unit" | "decimals">) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "No data";
  const formatted = new Intl.NumberFormat("en-IN", { maximumFractionDigits: metric.decimals }).format(value);
  if (metric.unit === "%") return `${formatted}%`;
  if (metric.unit === "people/km²") return `${formatted} / km²`;
  if (metric.unit === "per 1,000 people") return `${formatted} / 1,000`;
  if (metric.unit === "km/km²") return `${formatted} km/km²`;
  if (metric.unit === "km") return `${formatted} km`;
  if (metric.unit === "index points") return `${formatted} / 100`;
  return formatted;
}
