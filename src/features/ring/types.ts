export type RingDay = {
  date: string;
  source: 'ultrahuman-api' | 'health-connect';
  sleepMinutes: number | null;
  sleepScore: number | null;
  recoveryScore: number | null;
  hrvMs: number | null;
  restingHeartRateBpm: number | null;
  skinTempC: number | null;
  skinTempDeviationC: number | null;
  steps: number | null;
};

export type Metric = Exclude<keyof RingDay, 'date' | 'source'>;

export type RingSource = { credit: string; fetchDays: (token: string, now: Date) => Promise<RingDay[]> };
