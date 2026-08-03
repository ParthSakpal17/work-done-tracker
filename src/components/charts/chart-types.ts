/** Shared shape for every reusable visualization in this project. */
export type ChartDatum = {
  /** Stable key used for React keys and aria labels. */
  key: string;
  label: string;
  /** 0–100. */
  value: number;
};

export type ChartSeries = {
  key: string;
  label: string;
  points: { key: string; label: string; value: number }[];
};
