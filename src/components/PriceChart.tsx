import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { PricePoint } from '@/lib/stock';
import { colors } from './ui';

const HEIGHT = 180;
const PAD = 8;

export function PriceChart({ points, up }: { points: PricePoint[]; up: boolean }) {
  const [width, setWidth] = useState(0);
  const [tNow] = useState(() => Date.now());
  const color = up ? colors.success : colors.danger;

  // A step chart: price is flat between bets, then jumps when one resolves.
  const t0 = points[0].t;
  const tSpan = Math.max(tNow - t0, 1);
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const pSpan = max - min || max * 0.1 || 1;

  const x = (t: number) => ((t - t0) / tSpan) * width;
  const y = (p: number) => PAD + (1 - (p - (min - pSpan * 0.1)) / (pSpan * 1.2)) * (HEIGHT - PAD * 2);

  let line = `M 0 ${y(points[0].price)}`;
  for (let i = 1; i < points.length; i++) {
    line += ` L ${x(points[i].t)} ${y(points[i - 1].price)} L ${x(points[i].t)} ${y(points[i].price)}`;
  }
  line += ` L ${width} ${y(points[points.length - 1].price)}`;
  const area = `${line} L ${width} ${HEIGHT} L 0 ${HEIGHT} Z`;

  return (
    <View style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.35} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Line
            x1={0}
            x2={width}
            y1={y(points[0].price)}
            y2={y(points[0].price)}
            stroke={colors.border}
            strokeDasharray="4 4"
          />
          <Path d={area} fill="url(#fill)" />
          <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        </Svg>
      )}
    </View>
  );
}
