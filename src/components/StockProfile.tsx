import { useState } from 'react';
import { Text, View } from 'react-native';

import { coins } from '@/lib/format';
import { pct, summarize, ticker, usd, windowed, type UserStats } from '@/lib/stock';
import { PriceChart } from './PriceChart';
import { Card, Chip, colors, styles } from './ui';

const RANGES: { label: string; days: number | null }[] = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: 'ALL', days: null },
];

export function StockProfile({ stats }: { stats: UserStats }) {
  const [range, setRange] = useState<number | null>(null);
  const s = summarize(stats);
  const points = windowed(s.series, range);
  const change = s.price / points[0].price - 1;
  const up = change >= 0;

  const cells: [string, string, string?][] = [
    ['Record', `${s.wins}W – ${s.losses}L`],
    ['Win rate', s.winRate === null ? '–' : `${Math.round(s.winRate * 100)}%`],
    ['Streak', s.streakLabel, s.streakLabel.startsWith('W') ? colors.success : s.streakLabel.startsWith('L') ? colors.danger : undefined],
    ['Best streak', `W${s.bestStreak}`],
    ['All-time high', usd(s.high)],
    ['All-time low', usd(s.low)],
    ['Total staked', coins(s.totalStaked)],
    ['Coins lost', coins(s.coinsLost)],
    ['Open bets', String(stats.open_bets)],
    ['Market cap', coins(stats.balance)],
  ];

  return (
    <View style={{ gap: 12 }}>
      <View>
        <Text style={[styles.muted, { fontWeight: '700', letterSpacing: 1 }]}>
          {ticker(stats.username)} · {stats.display_name || stats.username}
        </Text>
        <Text style={{ color: colors.text, fontSize: 40, fontWeight: '900' }}>{usd(s.price)}</Text>
        <Text style={{ color: up ? colors.success : colors.danger, fontWeight: '700', fontSize: 16 }}>
          {up ? '▲' : '▼'} {usd(Math.abs(s.price - points[0].price))} ({pct(change)}){' '}
          <Text style={styles.muted}>{RANGES.find((r) => r.days === range)?.label}</Text>
        </Text>
      </View>

      <PriceChart points={points} up={up} />

      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        {RANGES.map((r) => (
          <Chip key={r.label} label={r.label} selected={range === r.days} onPress={() => setRange(r.days)} />
        ))}
      </View>

      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 0, padding: 0 }}>
        {cells.map(([label, value, color], i) => (
          <View
            key={label}
            style={{
              width: '50%',
              padding: 12,
              borderColor: colors.border,
              borderTopWidth: i >= 2 ? 1 : 0,
              borderLeftWidth: i % 2 ? 1 : 0,
            }}
          >
            <Text style={styles.muted}>{label}</Text>
            <Text style={[styles.body, { fontWeight: '700', color: color ?? colors.text }]}>{value}</Text>
          </View>
        ))}
      </Card>

      <Text style={styles.muted}>
        IPO’d at $100.00 on {new Date(stats.joined).toLocaleDateString()}. Kept bets push the price up, failed
        ones knock it down harder, and bigger stakes move it more.
      </Text>
    </View>
  );
}
