import { useId } from 'react';

import type { PricePoint } from '@/lib/stock';

const W = 800;
const H = 180;
const PAD = 10;

/** Step chart: the price is flat between bets and jumps when one resolves. */
export function PriceChart({
  points,
  up,
  now,
  className = 'h-72',
}: {
  points: PricePoint[];
  up: boolean;
  now: number;
  className?: string;
}) {
  const fillId = useId();
  const color = up ? 'var(--color-success)' : 'var(--color-danger)';
  const t0 = points[0].t;
  const tSpan = Math.max(now - t0, 1);
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const span = max - min || max * 0.1 || 1;

  const x = (t: number) => ((t - t0) / tSpan) * W;
  const y = (p: number) => PAD + (1 - (p - (min - span * 0.1)) / (span * 1.2)) * (H - PAD * 2);

  let line = `M 0 ${y(points[0].price)}`;
  for (let i = 1; i < points.length; i++) {
    line += ` L ${x(points[i].t)} ${y(points[i - 1].price)} L ${x(points[i].t)} ${y(points[i].price)}`;
  }
  line += ` L ${W} ${y(points[points.length - 1].price)}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full ${className}`} preserveAspectRatio="none" role="img" aria-label="Price chart">
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.35} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <line x1={0} x2={W} y1={y(points[0].price)} y2={y(points[0].price)} stroke="var(--color-line)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
      <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={`url(#${fillId})`} />
      <path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
