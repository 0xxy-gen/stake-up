import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BetCard } from '@/components/BetCard';
import { colors, Empty, Label, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { BET_SELECT, normalizeBet, type Bet } from '@/lib/types';

export default function Feed() {
  const { session, profile, refreshProfile } = useAuth();
  const me = session?.user.id;
  const [bets, setBets] = useState<Bet[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    // Settle anything overdue before showing the feed (stands in for a cron job).
    await supabase.rpc('resolve_due_bets');
    const { data } = await supabase
      .from('bets')
      .select(BET_SELECT)
      .order('created_at', { ascending: false })
      .limit(100);
    setBets((data ?? []).map(normalizeBet));
    refreshProfile();
  }, [refreshProfile]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const needsVote = bets.filter(
    (b) => b.creator !== me && b.status === 'voting' && !b.votes.some((v) => v.voter === me)
  );
  const mine = bets.filter((b) => b.creator === me && (b.status === 'active' || b.status === 'voting'));
  const friends = bets.filter((b) => b.creator !== me && !needsVote.includes(b));

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Text style={styles.h1}>Feed</Text>
          {profile && (
            <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 16 }}>
              {coins(profile.balance)}
            </Text>
          )}
        </View>

        {needsVote.length > 0 && (
          <>
            <Label>Needs your vote</Label>
            {needsVote.map((b) => <BetCard key={b.id} bet={b} showCreator />)}
          </>
        )}

        <Label>Your open bets</Label>
        {mine.length ? (
          mine.map((b) => <BetCard key={b.id} bet={b} />)
        ) : (
          <Empty>Nothing on the line. Make a bet from the ➕ tab.</Empty>
        )}

        <Label>Friends</Label>
        {friends.length ? (
          friends.map((b) => <BetCard key={b.id} bet={b} showCreator />)
        ) : (
          <Empty>No friend activity yet.</Empty>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
