/** Talks to the Rust function in api/firewall.rs; the types mirror adapters/http.rs in rust/firewall */

export type Decision = 'allow' | 'block' | 'missed';

export interface Card {
  request: string;
  clue: string;
}

export interface Round {
  /** Rebuilds the same round on the server when it is time to score it */
  seed: number;
  cards: Card[];
}

export interface Score {
  attacks: number;
  stopped: number;
  visitors: number;
  welcomed: number;
  verdicts: { isAttack: boolean; isCorrect: boolean; reason: string }[];
}

const TIMEOUT_MS = 8000;

const call = async <T>(init?: RequestInit): Promise<T> => {
  const response = await fetch('/api/firewall', {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Firewall API: ${response.status}`);
  return response.json();
};

export const dealRound = () => call<Round>();

export const scoreRound = (seed: number, decisions: Decision[]) =>
  call<Score>({
    body: JSON.stringify({ decisions, seed }),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
  });
