import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, colors, Empty, Input, Label, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

type Person = Pick<Profile, 'id' | 'username' | 'display_name'>;
type Friendship = {
  id: number;
  status: 'pending' | 'accepted';
  requester: Person;
  addressee: Person;
};

const FRIENDSHIP_SELECT =
  'id, status, requester:profiles!friendships_requester_fkey(id, username, display_name), addressee:profiles!friendships_addressee_fkey(id, username, display_name)';

function PersonRow({ person, children }: { person: Person; children?: React.ReactNode }) {
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable
        style={{ flex: 1 }}
        onPress={() => router.push({ pathname: '/user/[username]', params: { username: person.username } })}
      >
        <Text style={[styles.body, { fontWeight: '700' }]}>{person.display_name || person.username}</Text>
        <Text style={styles.muted}>@{person.username} ›</Text>
      </Pressable>
      <View style={styles.row}>{children}</View>
    </Card>
  );
}

export default function Friends() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('friendships').select(FRIENDSHIP_SELECT);
    if (!error) setFriendships(data as unknown as Friendship[]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function search(text: string) {
    setQuery(text);
    const q = text.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('id, username, display_name')
      .ilike('username', `%${q}%`)
      .neq('id', me!)
      .limit(15);
    setResults(data ?? []);
  }

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await action;
    if (error) Alert.alert('Oops', error.message);
    load();
  }

  const other = (f: Friendship) => (f.requester.id === me ? f.addressee : f.requester);
  const accepted = friendships.filter((f) => f.status === 'accepted');
  const incoming = friendships.filter((f) => f.status === 'pending' && f.addressee.id === me);
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requester.id === me);
  const knownIds = new Set(friendships.map((f) => other(f).id));

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <Text style={styles.h1}>Friends</Text>
        <Input placeholder="Search by username" autoCapitalize="none" value={query} onChangeText={search} />
        {results.map((p) => (
          <PersonRow key={p.id} person={p}>
            {knownIds.has(p.id) ? (
              <Text style={styles.muted}>added</Text>
            ) : (
              <Button
                title="Add"
                style={{ height: 36 }}
                onPress={() =>
                  run(supabase.from('friendships').insert({ requester: me, addressee: p.id }))
                }
              />
            )}
          </PersonRow>
        ))}

        {incoming.length > 0 && <Label>Requests</Label>}
        {incoming.map((f) => (
          <PersonRow key={f.id} person={f.requester}>
            <Button
              title="Accept"
              style={{ height: 36 }}
              onPress={() =>
                run(supabase.from('friendships').update({ status: 'accepted' }).eq('id', f.id))
              }
            />
            <Button
              title="✕"
              variant="secondary"
              style={{ height: 36 }}
              onPress={() => run(supabase.from('friendships').delete().eq('id', f.id))}
            />
          </PersonRow>
        ))}

        <Label>Your friends ({accepted.length})</Label>
        {accepted.length === 0 && (
          <Empty>Add at least one friend. They’re the ones who judge your proof.</Empty>
        )}
        {accepted.map((f) => (
          <PersonRow key={f.id} person={other(f)} />
        ))}

        {outgoing.length > 0 && <Label>Sent</Label>}
        {outgoing.map((f) => (
          <PersonRow key={f.id} person={f.addressee}>
            <Text style={styles.muted}>pending</Text>
          </PersonRow>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
