import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';

import { STATUS_LABEL } from '@/components/BetCard';
import { Button, Card, colors, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { coins, shortDate, timeLeft } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { BET_SELECT, normalizeBet, type Bet } from '@/lib/types';

export default function BetDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, refreshProfile } = useAuth();
  const me = session?.user.id;
  const [bet, setBet] = useState<Bet | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);

  const load = useCallback(async () => {
    await supabase.rpc('resolve_due_bets');
    const { data } = await supabase.from('bets').select(BET_SELECT).eq('id', id).single();
    if (!data) return;
    const b = normalizeBet(data);
    setBet(b);
    if (b.proof) {
      const { data: signed } = await supabase.storage
        .from('proofs')
        .createSignedUrl(b.proof.photo_path, 3600);
      setPhotoUrl(signed?.signedUrl ?? null);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function vote(approve: boolean) {
    setVoting(true);
    const { error } = await supabase.rpc('cast_vote', { p_bet_id: id, p_approve: approve });
    setVoting(false);
    if (error) Alert.alert('Vote failed', error.message);
    await load();
    refreshProfile();
  }

  if (!bet) {
    return (
      <View style={[styles.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  const isMine = bet.creator === me;
  const status = STATUS_LABEL[bet.status];
  const yes = bet.votes.filter((v) => v.approve).length;
  const no = bet.votes.length - yes;
  const myVote = bet.votes.find((v) => v.voter === me);
  const canSubmit = isMine && bet.status === 'active' && new Date(bet.deadline) > new Date();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={{ color: status.color, fontWeight: '800', letterSpacing: 1 }}>{status.text}</Text>
      <Text style={styles.h1}>{bet.title}</Text>
      {!!bet.description && <Text style={styles.body}>{bet.description}</Text>}

      <Card>
        <Pressable
          onPress={() =>
            router.push({ pathname: '/user/[username]', params: { username: bet.creator_profile.username } })
          }
        >
          <Row label="Who" value={`${isMine ? 'You' : `@${bet.creator_profile.username}`} ›`} />
        </Pressable>
        <Row label="Stake" value={coins(bet.stake)} />
        <Row label="Deadline" value={`${shortDate(bet.deadline)} (${timeLeft(bet.deadline)})`} />
        {bet.status === 'voting' && bet.voting_ends_at && (
          <Row label="Voting ends" value={timeLeft(bet.voting_ends_at)} />
        )}
      </Card>

      {canSubmit && (
        <Button
          title="📸  Take proof photo"
          onPress={() => router.push({ pathname: '/camera/[id]', params: { id: bet.id } })}
        />
      )}

      {bet.proof && (
        <>
          {photoUrl ? (
            <Image
              source={{ uri: photoUrl }}
              style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 16, backgroundColor: colors.card }}
            />
          ) : (
            <ActivityIndicator color={colors.accent} />
          )}
          <Text style={styles.muted}>Taken in-app {shortDate(bet.proof.taken_at)}</Text>

          <Card style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            <Text style={[styles.body, { color: colors.success, fontWeight: '800' }]}>👍 {yes}</Text>
            <Text style={[styles.body, { color: colors.danger, fontWeight: '800' }]}>👎 {no}</Text>
          </Card>
        </>
      )}

      {!isMine && bet.status === 'voting' && (
        <View style={styles.row}>
          <Button
            title={myVote?.approve === true ? '✓ Legit' : 'Legit'}
            onPress={() => vote(true)}
            loading={voting}
            style={{ flex: 1 }}
          />
          <Button
            title={myVote?.approve === false ? '✓ Cap' : 'Cap'}
            variant="danger"
            onPress={() => vote(false)}
            loading={voting}
            style={{ flex: 1 }}
          />
        </View>
      )}

      {bet.status === 'won' && (
        <Text style={[styles.body, { color: colors.success }]}>
          Proof accepted. {isMine ? 'Your' : 'Their'} stake was returned.
        </Text>
      )}
      {bet.status === 'lost' && (
        <Text style={[styles.body, { color: colors.danger }]}>
          {bet.proof ? 'Proof rejected by friends.' : 'No proof before the deadline.'}{' '}
          {coins(bet.stake)} was split among {isMine ? 'your' : 'their'} friends.
        </Text>
      )}
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between' }]}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.body, { flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}
