import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, colors, Input, styles } from '@/components/ui';
import { supabase } from '@/lib/supabase';

export default function SignIn() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      if (mode === 'signIn') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        return;
      }

      const handle = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(handle)) {
        throw new Error('Username must be 3–20 characters: letters, numbers, underscores.');
      }
      const { data: taken } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', handle)
        .maybeSingle();
      if (taken) throw new Error('That username is taken.');

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { username: handle } },
      });
      if (error) throw error;
      if (!data.session) {
        Alert.alert('Check your email', 'Confirm your address, then sign in.');
        setMode('signIn');
      }
    } catch (e) {
      Alert.alert('Oops', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}
      >
        <Text style={[styles.h1, { fontSize: 44 }]}>
          Stake<Text style={{ color: colors.accent }}>Up</Text>
        </Text>
        <Text style={[styles.muted, { fontSize: 16, marginBottom: 16 }]}>
          Put coins on it. Prove it with a photo. Or pay your friends.
        </Text>

        {mode === 'signUp' && (
          <Input
            placeholder="username"
            autoCapitalize="none"
            value={username}
            onChangeText={setUsername}
          />
        )}
        <Input
          placeholder="email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Input placeholder="password" secureTextEntry value={password} onChangeText={setPassword} />

        <Button
          title={mode === 'signIn' ? 'Sign in' : 'Create account'}
          onPress={submit}
          loading={busy}
          disabled={!email || password.length < 6}
        />
        <Pressable onPress={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}>
          <Text style={[styles.muted, { textAlign: 'center', padding: 8 }]}>
            {mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
