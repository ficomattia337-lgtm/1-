import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, X } from 'lucide-react';

interface QrCameraScannerProps {
  onDetected: (rawText: string) => void;
  onClose: () => void;
}

export const QrCameraScanner: React.FC<QrCameraScannerProps> = ({
  onDetected,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMsg(
          'Fotocamera non supportata in questo browser o contesto. Puoi caricare una foto del QR oppure incollare il codice/link qui sotto.'
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraReady(true);

        timerId = window.setInterval(() => {
          if (!active || !videoRef.current || !canvasRef.current) return;
          const v = videoRef.current;
          if (v.readyState < 2 || v.videoWidth === 0 || v.videoHeight === 0) return;

          const canvas = canvasRef.current;
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (code && code.data) {
            active = false;
            onDetected(code.data);
          }
        }, 180);
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setErrorMsg(
            'Permesso fotocamera negato o bloccato. Consenti la fotocamera nelle impostazioni del browser oppure usa "Carica foto QR" / incolla il codice qui sotto.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setErrorMsg(
            'Nessuna fotocamera rilevata su questo dispositivo. Usa "Carica foto QR" oppure incolla il codice qui sotto.'
          );
        } else {
          setErrorMsg(
            'Impossibile avviare la fotocamera in questo contesto. Carica una foto del QR o incolla il codice/link qui sotto.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      active = false;
      if (timerId !== null) window.clearInterval(timerId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onDetected]);

  const handleImageFileQr = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
        if (code && code.data) {
          onDetected(code.data);
        } else {
          setErrorMsg('Nessun QR code leggibile trovato nell’immagine selezionata.');
        }
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setErrorMsg('Impossibile leggere il file immagine.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
    e.target.value = '';
  };

  return (
    <div className="p-4 rounded-xl bg-zinc-100/80 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Camera className="w-4 h-4 text-violet-500" />
          <span>Scanner QR Fotocamera</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-200 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Chiudi fotocamera"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {errorMsg ? (
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
          {errorMsg}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-black aspect-video max-h-64 mx-auto flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!cameraReady && (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-white/80">
              Avvio fotocamera in corso...
            </div>
          )}
          <div className="pointer-events-none absolute inset-6 border-2 border-white/60 rounded-2xl" />
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-300 dark:border-slate-700 bg-white dark:bg-[#121622] text-xs font-medium cursor-pointer hover:bg-zinc-50 dark:hover:bg-slate-800">
          <ImageUp className="w-3.5 h-3.5 text-violet-500" />
          <span>Carica foto QR</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageFileQr}
            className="hidden"
          />
        </label>
        <span className="text-[11px] text-zinc-500 dark:text-slate-400">
          Inquadra il QR generato sul PC
        </span>
      </div>
    </div>
  );
};
