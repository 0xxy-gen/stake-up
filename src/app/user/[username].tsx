import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';

import { StockProfile } from '@/components/StockProfile';
import { Button, colors, Empty, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ticker, type UserStats } from '@/lib/stock';
import { supabase } from '@/lib/supabase';

export default function UserPage() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { session } = useAuth();
  const [stats, setStats] = useState<UserStats | null | undefined>(undefined);
  const [requested, setRequested] = useState(false);

  useFocusEffect(
    useCallback(() => {
      supabase.rpc('user_stats', { p_username: username }).then(({ data }) => setStats(data ?? null));
    }, [username])
  );

  async function addFriend() {
    if (!stats || !session) return;
    const { error } = await supabase
      .from('friendships')
      .insert({ requester: session.user.id, addressee: stats.id });
    if (error && error.code !== '23505') Alert.alert('Oops', error.message);
    setRequested(true);
  }

  if (stats === undefined) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (stats === null) {
    return (
      <View style={[styles.screen, styles.content]}>
        <Empty>No one goes by @{username}.</Empty>
      </View>
    );
  }

  const isMe = stats.id === session?.user.id;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: ticker(stats.username) }} />
      <StockProfile stats={stats} />
      {!isMe &&
        (stats.is_friend ? (
          <Text style={[styles.muted, { textAlign: 'center' }]}>✓ Friends</Text>
        ) : (
          <Button
            title={requested ? 'Request sent' : 'Add friend'}
            onPress={addFriend}
            disabled={requested}
          />
        ))}
    </ScrollView>
  );
}
