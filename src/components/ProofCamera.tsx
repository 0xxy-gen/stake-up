'use client';

import { useEffect, useRef, useState } from 'react';

import { Button } from './ui';

/**
 * Webcam dialog. Proof can only come from here: there's deliberately no file
 * picker, and the server stamps the time when the proof is submitted.
 */
export function ProofCamera({ onSubmit, onClose }: { onSubmit: (photo: Blob) => Promise<void>; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(() =>
    navigator.mediaDevices ? null : 'This browser can’t open the camera. Use Chrome, Safari or Edge over https or localhost.'
  );
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (photo || !navigator.mediaDevices) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setError('Camera blocked. Allow camera access in your browser’s address bar, then try again.'));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [photo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function capture() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext('2d')!;
    // Webcams are shown mirrored; save the photo the same way the user saw it.
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0);
    canvas.toBlob((blob) => blob && setPhoto({ blob, url: URL.createObjectURL(blob) }), 'image/jpeg', 0.85);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-8 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Take proof photo">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] border-4 border-card bg-card shadow-[0_10px_0_var(--color-accent-deep)]">
        <div className="flex items-center justify-between px-6 py-4">
          <h2 className="text-xl font-semibold">📸 Take proof photo</h2>
          <button onClick={onClose} className="text-2xl text-muted hover:text-ink" aria-label="Close camera">
            ✕
          </button>
        </div>
        <div className="relative aspect-video bg-black">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={photo.url} alt="Your proof" className="h-full w-full object-cover" />
          ) : (
            <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          )}
          {error && <p className="absolute inset-x-10 top-1/2 -translate-y-1/2 text-center">{error}</p>}
        </div>
        <div className="flex items-center justify-center gap-3 px-6 py-5">
          {photo ? (
            <>
              <Button variant="secondary" onClick={() => setPhoto(null)} disabled={busy}>
                Retake
              </Button>
              <Button onClick={submit} loading={busy}>
                Submit proof
              </Button>
            </>
          ) : (
            <Button onClick={capture} disabled={!!error} className="px-10">
              📸 Capture
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
