import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { coins, timeLeft } from '@/lib/format';
import type { Bet } from '@/lib/types';
import { colors, styles } from './ui';

export const STATUS_LABEL: Record<Bet['status'], { text: string; color: string }> = {
  active: { text: 'IN PROGRESS', color: colors.warn },
  voting: { text: 'VOTING', color: colors.accent },
  won: { text: 'DONE ✓', color: colors.success },
  lost: { text: 'FAILED', color: colors.danger },
};

export function BetCard({ bet, showCreator }: { bet: Bet; showCreator?: boolean }) {
  const status = STATUS_LABEL[bet.status];
  const sub =
    bet.status === 'active'
      ? timeLeft(bet.deadline)
      : bet.status === 'voting' && bet.voting_ends_at
        ? `voting · ${timeLeft(bet.voting_ends_at)}`
        : '';

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/bet/[id]', params: { id: bet.id } })}
      style={({ pressed }) => [styles.card, { opacity: pressed ? 0.8 : 1 }]}
    >
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={{ color: status.color, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>
          {status.text}
        </Text>
        <Text style={{ color: colors.text, fontWeight: '700' }}>{coins(bet.stake)}</Text>
      </View>
      <Text style={[styles.body, { fontSize: 17, fontWeight: '700' }]}>{bet.title}</Text>
      <Text style={styles.muted}>
        {showCreator ? (
          <Text
            style={{ color: colors.accent }}
            onPress={() =>
              router.push({ pathname: '/user/[username]', params: { username: bet.creator_profile.username } })
            }
          >
            @{bet.creator_profile.username}
          </Text>
        ) : (
          'You'
        )}
        {sub ? ` · ${sub}` : ''}
      </Text>
    </Pressable>
  );
}
