import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Chip, colors, Input, Label, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { supabase } from '@/lib/supabase';

const DEADLINES = [
  { label: '1 hour', hours: 1 },
  { label: '6 hours', hours: 6 },
  { label: 'Tonight', hours: -1 },
  { label: '1 day', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '1 week', hours: 168 },
];
const STAKES = [50, 100, 250, 500];

function deadlineFrom(hours: number): Date {
  if (hours === -1) {
    const d = new Date();
    d.setHours(23, 59, 0, 0);
    // If it's already late, "tonight" means tomorrow night.
    if (d.getTime() - Date.now() < 30 * 60000) d.setDate(d.getDate() + 1);
    return d;
  }
  return new Date(Date.now() + hours * 3600000);
}

export default function NewBet() {
  const { profile, refreshProfile } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stake, setStake] = useState('100');
  const [deadlineHours, setDeadlineHours] = useState(24);
  const [busy, setBusy] = useState(false);

  const stakeNum = parseInt(stake, 10) || 0;
  const deadline = deadlineFrom(deadlineHours);
  const valid = title.trim().length >= 3 && stakeNum > 0 && stakeNum <= (profile?.balance ?? 0);

  async function create() {
    setBusy(true);
    const { data, error } = await supabase.rpc('create_bet', {
      p_title: title,
      p_description: description,
      p_stake: stakeNum,
      p_deadline: deadline.toISOString(),
    });
    setBusy(false);
    if (error) {
      Alert.alert('Could not create bet', error.message);
      return;
    }
    setTitle('');
    setDescription('');
    refreshProfile();
    router.push({ pathname: '/bet/[id]', params: { id: data as string } });
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>New bet</Text>
        <Text style={styles.muted}>
          Your stake gets locked now. Post photo proof before the deadline and your friends vote.
          Fail, and it’s split between them.
        </Text>

        <Label>I will…</Label>
        <Input placeholder="go to the gym" value={title} onChangeText={setTitle} maxLength={120} />
        <Input
          placeholder="What counts as proof? (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          style={{ minHeight: 70 }}
        />

        <Label>Deadline</Label>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {DEADLINES.map((d) => (
            <Chip
              key={d.label}
              label={d.label}
              selected={deadlineHours === d.hours}
              onPress={() => setDeadlineHours(d.hours)}
            />
          ))}
        </View>
        <Text style={styles.muted}>
          Due {deadline.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
        </Text>

        <Label>Stake</Label>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {STAKES.map((s) => (
            <Chip key={s} label={String(s)} selected={stakeNum === s} onPress={() => setStake(String(s))} />
          ))}
        </View>
        <Input keyboardType="number-pad" value={stake} onChangeText={setStake} />
        <Text style={[styles.muted, stakeNum > (profile?.balance ?? 0) && { color: colors.danger }]}>
          Balance: {coins(profile?.balance ?? 0)}
        </Text>

        <Button
          title={`Lock ${coins(stakeNum)}`}
          onPress={create}
          loading={busy}
          disabled={!valid}
          style={{ marginTop: 12 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
