'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from './ui';

/**
 * Full-screen live camera. Proof can only come from here: there's deliberately
 * no file picker, and the server stamps the time when the proof is submitted.
 */
export function ProofCamera({ onSubmit, onClose }: { onSubmit: (photo: Blob) => Promise<void>; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [error, setError] = useState<string | null>(() =>
    navigator.mediaDevices ? null : 'This browser can’t open the camera. Try Safari or Chrome over https.'
  );
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (photo || !navigator.mediaDevices) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1080 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setError('Camera blocked. Allow camera access in your browser to take proof.'));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, photo]);

  function capture() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d')!;
    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(v, 0, 0);
    canvas.toBlob((blob) => blob && setPhoto({ blob, url: URL.createObjectURL(blob) }), 'image/jpeg', 0.8);
  }

  async function submit() {
    if (!photo) return;
    setBusy(true);
    try {
      await onSubmit(photo.blob);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-md flex-col bg-black">
      <div className="relative flex-1 overflow-hidden">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={photo.url} alt="Your proof" className="h-full w-full object-cover" />
        ) : (
          <video
            ref={video}
            autoPlay
            playsInline
            muted
            className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
          />
        )}
        {error && <p className="absolute inset-x-6 top-1/3 text-center text-ink">{error}</p>}
        <div className="absolute inset-x-0 top-0 flex justify-between p-4 text-3xl">
          <button onClick={onClose} aria-label="Close camera">✕</button>
          {!photo && (
            <button onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')} aria-label="Flip camera">
              🔄
            </button>
          )}
        </div>
      </div>
      <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {photo ? (
          <>
            <Button className="w-full" onClick={submit} loading={busy}>
              Submit proof
            </Button>
            <Button variant="secondary" className="w-full" onClick={() => setPhoto(null)} disabled={busy}>
              Retake
            </Button>
          </>
        ) : (
          <button
            onClick={capture}
            disabled={!!error}
            aria-label="Take photo"
            className="mx-auto block h-20 w-20 rounded-full border-[5px] border-white bg-accent disabled:bg-muted"
          />
        )}
      </div>
    </div>
  );
}
