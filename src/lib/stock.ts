// Turns someone's bet history into a "stock": everyone IPOs at $100.00,
// a kept bet pushes the price up, a failed one knocks it down harder.
// Bigger stakes move the price more.

export type HistoryPoint = { won: boolean; stake: number; at: string };

export type UserStats = {
  id: string;
  username: string;
  display_name: string;
  balance: number;
  joined: string;
  is_friend: boolean;
  friend_count: number;
  open_bets: number;
  history: HistoryPoint[];
};

export type PricePoint = { t: number; price: number };

export const IPO_PRICE = 100;

function move(p: HistoryPoint): number {
  const weight = Math.min(p.stake, 1000) / 1000; // 0..1
  return p.won ? 1 + (0.03 + weight * 0.07) : 1 - (0.05 + weight * 0.1);
}

export function priceSeries(stats: UserStats): PricePoint[] {
  const points: PricePoint[] = [{ t: new Date(stats.joined).getTime(), price: IPO_PRICE }];
  let price = IPO_PRICE;
  for (const h of stats.history) {
    price *= move(h);
    points.push({ t: new Date(h.at).getTime(), price });
  }
  return points;
}

/** Points inside a time window, plus the price going into it so the line starts at the left edge. */
export function windowed(series: PricePoint[], days: number | null): PricePoint[] {
  if (days === null) return series;
  const cutoff = Date.now() - days * 86400000;
  const before = series.filter((p) => p.t < cutoff);
  const inside = series.filter((p) => p.t >= cutoff);
  const start = before.length ? before[before.length - 1].price : series[0].price;
  return [{ t: cutoff, price: start }, ...inside];
}

export function summarize(stats: UserStats) {
  const h = stats.history;
  const wins = h.filter((x) => x.won).length;
  const losses = h.length - wins;

  let streak = 0;
  for (let i = h.length - 1; i >= 0 && h[i].won === h[h.length - 1].won; i--) streak++;
  const streakLabel = h.length ? `${h[h.length - 1].won ? 'W' : 'L'}${streak}` : '–';

  let best = 0;
  let run = 0;
  for (const x of h) {
    run = x.won ? run + 1 : 0;
    best = Math.max(best, run);
  }

  const series = priceSeries(stats);
  const prices = series.map((p) => p.price);

  return {
    wins,
    losses,
    winRate: h.length ? wins / h.length : null,
    streakLabel,
    bestStreak: best,
    totalStaked: h.reduce((s, x) => s + x.stake, 0),
    coinsLost: h.filter((x) => !x.won).reduce((s, x) => s + x.stake, 0),
    price: prices[prices.length - 1],
    high: Math.max(...prices),
    low: Math.min(...prices),
    series,
  };
}

export const ticker = (username: string) => `$${username.toUpperCase()}`;
export const usd = (n: number) => `$${n.toFixed(2)}`;
export const pct = (n: number) => `${n >= 0 ? '+' : ''}${(n * 100).toFixed(2)}%`;
