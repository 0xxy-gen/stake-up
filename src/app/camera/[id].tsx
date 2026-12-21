import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Image, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, colors, styles } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

// Proof can only come from this screen: there's deliberately no photo-library picker,
// and the server stamps the time when the proof is submitted.
export default function ProofCamera() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function capture() {
    if (!camera.current || !ready) return;
    const photo = await camera.current.takePictureAsync({ quality: 0.6 });
    setPhotoUri(photo.uri);
  }

  async function submit() {
    if (!photoUri || !session) return;
    setUploading(true);
    try {
      // On web the camera hands back a data: URL rather than a file on disk.
      const body =
        Platform.OS === 'web'
          ? await (await fetch(photoUri)).arrayBuffer()
          : await new File(photoUri).arrayBuffer();
      const path = `${session.user.id}/${id}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('proofs')
        .upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;

      const { error } = await supabase.rpc('submit_proof', { p_bet_id: id, p_photo_path: path });
      if (error) throw error;
      router.back();
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  }

  if (!permission) return <View style={styles.screen} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.screen, { justifyContent: 'center', padding: 24, gap: 16 }]}>
        <Text style={styles.h2}>Camera access needed</Text>
        <Text style={styles.muted}>Proof photos have to be taken live in the app.</Text>
        <Button title="Allow camera" onPress={requestPermission} />
        <Button title="Cancel" variant="secondary" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {photoUri ? (
        <Image source={{ uri: photoUri }} style={{ flex: 1 }} resizeMode="cover" />
      ) : (
        <CameraView
          ref={camera}
          style={{ flex: 1 }}
          facing={facing}
          mirror={facing === 'front'}
          onCameraReady={() => setReady(true)}
        />
      )}

      <SafeAreaView
        edges={['top', 'bottom']}
        style={{ position: 'absolute', inset: 0, justifyContent: 'space-between', padding: 16 }}
        pointerEvents="box-none"
      >
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={{ color: '#fff', fontSize: 28 }}>✕</Text>
          </Pressable>
          {!photoUri && (
            <Pressable onPress={() => setFacing(facing === 'back' ? 'front' : 'back')} hitSlop={12}>
              <Text style={{ color: '#fff', fontSize: 26 }}>🔄</Text>
            </Pressable>
          )}
        </View>

        {photoUri ? (
          <View style={{ gap: 10 }}>
            <Button title="Submit proof" onPress={submit} loading={uploading} />
            <Button title="Retake" variant="secondary" onPress={() => setPhotoUri(null)} disabled={uploading} />
          </View>
        ) : (
          <Pressable
            onPress={capture}
            disabled={!ready}
            style={{
              alignSelf: 'center',
              width: 78,
              height: 78,
              borderRadius: 39,
              borderWidth: 5,
              borderColor: '#fff',
              backgroundColor: ready ? colors.accent : '#555',
            }}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
