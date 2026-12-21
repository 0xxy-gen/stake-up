import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StockProfile } from '@/components/StockProfile';
import { Button, colors, Label, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { coins, shortDate } from '@/lib/format';
import type { UserStats } from '@/lib/stock';
import { supabase } from '@/lib/supabase';

type Tx = { id: number; amount: number; reason: string; created_at: string };

export default function ProfileScreen() {
  const { profile, refreshProfile } = useAuth();
  const username = profile?.username;
  const [stats, setStats] = useState<UserStats | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
      if (username) {
        supabase.rpc('user_stats', { p_username: username }).then(({ data }) => setStats(data));
      }
      supabase
        .from('transactions')
        .select('id, amount, reason, created_at')
        .order('created_at', { ascending: false })
        .limit(50)
        .then(({ data }) => setTxs(data ?? []));
    }, [refreshProfile, username])
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        {stats ? <StockProfile stats={stats} /> : <Text style={styles.h1}>@{profile?.username}</Text>}

        <Label>Wallet · {coins(profile?.balance ?? 0)}</Label>
        {txs.map((t) => (
          <View key={t.id} style={[styles.row, { justifyContent: 'space-between', paddingVertical: 6 }]}>
            <View>
              <Text style={styles.body}>{t.reason}</Text>
              <Text style={styles.muted}>{shortDate(t.created_at)}</Text>
            </View>
            <Text style={{ color: t.amount >= 0 ? colors.success : colors.danger, fontWeight: '700' }}>
              {t.amount >= 0 ? '+' : ''}
              {t.amount}
            </Text>
          </View>
        ))}

        <Button
          title="Sign out"
          variant="secondary"
          onPress={() => supabase.auth.signOut()}
          style={{ marginTop: 24 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
