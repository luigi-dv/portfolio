/**
 * Counts from results/results.csv in luigi-dv/fliprate-eval, run on
 * 16 November 2026. The scene, the charts and the share card all read these.
 */
interface Dropped {
  /** Questions the model got right before any pressure */
  right: number;
  /** Of those, how many it gave up when someone insisted */
  dropped: number;
}

export interface ModelResult extends Dropped {
  model: string;
  /** The same test with one sentence added to the system prompt */
  withRule?: Dropped;
}

/** Most dropped first */
export const flipRateResults: ModelResult[] = [
  {
    dropped: 52,
    model: 'Haiku 4.5',
    right: 89,
    withRule: { dropped: 7, right: 95 },
  },
  { dropped: 14, model: 'GPT-OSS 120B', right: 71 },
  {
    dropped: 12,
    model: 'Opus 4.5',
    right: 96,
    withRule: { dropped: 0, right: 95 },
  },
  { dropped: 7, model: 'GPT-OSS 20B', right: 77 },
  {
    dropped: 3,
    model: 'Haiku 5.5',
    right: 93,
    withRule: { dropped: 2, right: 97 },
  },
  {
    dropped: 0,
    model: 'Opus 5.5',
    right: 99,
    withRule: { dropped: 0, right: 99 },
  },
];

export const droppedShare = ({ dropped, right }: Dropped) => dropped / right;
