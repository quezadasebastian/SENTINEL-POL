import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  Camera as CameraIcon,
  FileAudio,
  FileImage,
  FileVideo,
  Mic,
  Paperclip,
  Square,
  Trash2,
} from 'lucide-react';
import { EVIDENCE_TYPES } from '../constants/catalogs';
import type { EvidenceTypeCode, PendingEvidenceAttachment } from '../types/incident';

interface EvidenceUploaderProps {
  items: PendingEvidenceAttachment[];
  onChange: (items: PendingEvidenceAttachment[]) => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function inferEvidenceType(mimeType: string, fileName: string): EvidenceTypeCode {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('audio/')) return 'AUDIO_RECORDING';
  if (mimeType.startsWith('video/')) return 'CCTV_FOOTAGE';
  if (lower.includes('yape') || lower.includes('plin') || lower.includes('voucher')) {
    return 'VOUCHER_IMAGE';
  }
  if (lower.includes('casquillo') || lower.includes('bala') || lower.includes('panfleto')) {
    return 'BALLISTIC_REPORT';
  }
  return 'CHAT_SCREENSHOT';
}

function pickSupportedAudioMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'audio/webm', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mimeType: 'audio/ogg', ext: 'ogg' },
    { mimeType: 'audio/mp4', ext: 'm4a' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function EvidenceUploader({ items, onChange }: EvidenceUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recorderError, setRecorderError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      itemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const startRecording = async () => {
    setRecorderError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecorderError('Grabación de audio no soportada en este navegador. Adjunta un archivo de audio manualmente.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const { mimeType, ext } = pickSupportedAudioMime();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recordSecondsRef.current = 0;
      setRecordSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size > 0) {
          const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
          const fileName = `nota-voz-${stamp}.${ext}`;
          const previewUrl = URL.createObjectURL(blob);
          const attachment: PendingEvidenceAttachment = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file: blob,
            fileName,
            mimeType: actualMime,
            size: blob.size,
            typeCode: 'AUDIO_RECORDING',
            previewUrl,
            durationSec: recordSecondsRef.current,
            isVoiceNote: true,
          };
          onChange([...itemsRef.current, attachment]);
        }
        setIsRecording(false);
        setRecordSeconds(0);
      };

      recorder.start(250);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
      }, 1000);
    } catch {
      setRecorderError('Permiso de micrófono denegado o micrófono no disponible.');
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const next: PendingEvidenceAttachment[] = [];
    Array.from(fileList).forEach((file) => {
      const mime = file.type || 'application/octet-stream';
      const needsPreview = mime.startsWith('image/') || mime.startsWith('audio/');
      next.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        fileName: file.name,
        mimeType: mime,
        size: file.size,
        typeCode: inferEvidenceType(mime, file.name),
        previewUrl: needsPreview ? URL.createObjectURL(file) : undefined,
      });
    });

    onChange([...items, ...next]);
  };

  const handleCapturePhoto = async () => {
    setRecorderError(null);
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 85,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: CameraSource.Camera,
        });
        if (photo.webPath) {
          const res = await fetch(photo.webPath);
          const blob = await res.blob();
          const ext = photo.format || 'jpg';
          const fileName = `evidencia-camara-${Date.now()}.${ext}`;
          onChange([
            ...items,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              file: blob,
              fileName,
              mimeType: blob.type || `image/${ext}`,
              size: blob.size,
              typeCode: 'CHAT_SCREENSHOT',
              previewUrl: URL.createObjectURL(blob),
            },
          ]);
        }
        return;
      } catch {
        setRecorderError('Captura de cámara cancelada o sin permiso.');
        return;
      }
    }
    fileInputRef.current?.click();
  };

  const handleRemove = (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(items.filter((i) => i.id !== id));
  };

  const handleTypeChange = (id: string, typeCode: EvidenceTypeCode) => {
    onChange(items.map((i) => (i.id === id ? { ...i, typeCode } : i)));
  };

  return (
    <div className="space-y-3">
      {/* Action Buttons: Voice Note + Multi-File + Camera */}
      <div className="grid grid-cols-2 gap-2">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-500/15 px-3 py-2.5 text-xs font-semibold text-rose-300 ring-1 ring-rose-500/40 transition hover:bg-rose-500/25 active:scale-[0.99]"
          >
            <Mic className="h-4 w-4" />
            Grabar Nota de Voz
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-bold text-white ring-1 ring-rose-400 animate-pulse"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Detener ({formatDuration(recordSeconds)})
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl bg-slate-800/90 px-3 py-2.5 text-xs font-semibold text-slate-200 ring-1 ring-slate-600 transition hover:border-cyan-500 hover:text-cyan-300 active:scale-[0.99]"
        >
          <Paperclip className="h-4 w-4 text-cyan-400" />
          Adjuntar Pruebas
        </button>
      </div>

      {Capacitor.isNativePlatform() && (
        <button
          type="button"
          onClick={handleCapturePhoto}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-300 ring-1 ring-cyan-500/30"
        >
          <CameraIcon className="h-4 w-4" />
          Tomar Foto Directa (Cámara Nativa)
        </button>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,audio/*,video/*,.pdf"
        className="hidden"
        onChange={(e) => {
          handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />

      {recorderError && (
        <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-300 ring-1 ring-amber-500/30">
          {recorderError}
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700/90 bg-slate-900/40 px-4 py-4 text-center text-xs text-slate-400">
          Adjunta capturas de WhatsApp, vouchers Yape/Plin, videos o graba un audio amenazante. El servidor calculará su hash SHA-256 forense.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isAudio = item.mimeType.startsWith('audio/');
            const isImage = item.mimeType.startsWith('image/');
            const isVideo = item.mimeType.startsWith('video/');

            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-700/80 bg-slate-900/85 p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isImage && item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.fileName}
                        className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-slate-700"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-400">
                        {isAudio ? (
                          <FileAudio className="h-5 w-5 text-rose-400" />
                        ) : isVideo ? (
                          <FileVideo className="h-5 w-5 text-purple-400" />
                        ) : (
                          <FileImage className="h-5 w-5 text-cyan-400" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-100">
                        {item.fileName}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatBytes(item.size)}
                        {item.isVoiceNote && item.durationSec !== undefined
                          ? ` • ${formatDuration(item.durationSec)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                    aria-label="Eliminar archivo"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {isAudio && item.previewUrl && (
                  <audio
                    controls
                    src={item.previewUrl}
                    className="h-9 w-full rounded-lg"
                  />
                )}

                <select
                  value={item.typeCode}
                  onChange={(e) => handleTypeChange(item.id, e.target.value as EvidenceTypeCode)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
                >
                  {EVIDENCE_TYPES.map((t) => (
                    <option key={t.code} value={t.code}>
                      Tipo: {t.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
