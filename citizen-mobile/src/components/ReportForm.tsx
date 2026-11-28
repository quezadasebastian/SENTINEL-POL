import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Loader2,
  Lock,
  MapPin,
  Send,
  Shield,
  ShieldCheck,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import {
  CURRENCY_OPTIONS,
  EXTORTION_MODALITIES,
  MODALITY_MAP,
  PAYMENT_FREQUENCIES,
  QUICK_LOCATIONS,
} from '../constants/catalogs';
import {
  ApiHttpError,
  createPublicIncident,
  extractSha256,
  NetworkOfflineError,
  uploadIncidentEvidence,
} from '../services/api';
import { enqueueOfflineReport } from '../services/offlineStorage';
import type {
  CreateIncidentPayload,
  CreateIncidentResponse,
  CurrencyCode,
  ModalityCode,
  OfflinePendingReport,
  PaymentFrequency,
  PendingEvidenceAttachment,
  SavedReportRecord,
  UploadedEvidenceSummary,
} from '../types/incident';
import { EvidenceUploader } from './EvidenceUploader';
import { LocationPicker } from './LocationPicker';

interface ReportFormProps {
  onReportSaved: (record: SavedReportRecord) => void;
  onQueueUpdated: () => Promise<void> | void;
  onTrackCode: (trackingCode: string) => void;
}

interface UploadProgressState {
  phase: 'incident' | 'evidence';
  currentIndex: number;
  totalFiles: number;
  currentFileName: string;
  percent: number;
}

interface ConfirmationState {
  mode: 'online' | 'offline';
  incident?: CreateIncidentResponse;
  modalityCode: ModalityCode;
  evidences: UploadedEvidenceSummary[];
}

export function ReportForm({
  onReportSaved,
  onQueueUpdated,
  onTrackCode,
}: ReportFormProps) {
  const defaultLoc = QUICK_LOCATIONS[0];

  const [modalityCode, setModalityCode] = useState<ModalityCode>('BUSINESS_PROTECTION_RACKET');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
  const [complainantName, setComplainantName] = useState('');
  const [complainantDni, setComplainantDni] = useState('');
  const [complainantPhone, setComplainantPhone] = useState('');

  const [demandedAmount, setDemandedAmount] = useState('1500');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('PEN');
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>('WEEKLY');

  const [suspectAlias, setSuspectAlias] = useState('');
  const [extortionistPhone, setExtortionistPhone] = useState('');
  const [digitalWalletTag, setDigitalWalletTag] = useState('');

  const [longitude, setLongitude] = useState<number>(defaultLoc.longitude);
  const [latitude, setLatitude] = useState<number>(defaultLoc.latitude);
  const [streetAddress, setStreetAddress] = useState('');
  const [narrative, setNarrative] = useState('');

  const [evidences, setEvidences] = useState<PendingEvidenceAttachment[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [copied, setCopied] = useState(false);

  const resetForm = () => {
    setComplainantName('');
    setComplainantDni('');
    setComplainantPhone('');
    setDemandedAmount('1500');
    setSuspectAlias('');
    setExtortionistPhone('');
    setDigitalWalletTag('');
    setStreetAddress('');
    setNarrative('');
    evidences.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setEvidences([]);
    setFormError(null);
    setConfirmation(null);
    setCopied(false);
  };

  const validateForm = (): string | null => {
    const parsedAmount = Number(demandedAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return 'El monto exigido debe ser mayor a 0.';
    }

    if (!isAnonymous) {
      if (complainantName.trim().length < 3) {
        return 'Ingresa tu nombre completo o activa la Denuncia Anónima Protegida.';
      }
      if (!/^\d{8}$/.test(complainantDni.trim())) {
        return 'El DNI debe contener exactamente 8 dígitos numéricos.';
      }
      if (complainantPhone.trim().length < 7) {
        return 'Ingresa un número de celular de contacto válido.';
      }
    }

    if (streetAddress.trim().length < 5) {
      return 'Ingresa la dirección o referencia exacta del lugar de los hechos.';
    }

    if (narrative.trim().length < 10) {
      return 'Describe brevemente los hechos (mínimo 10 caracteres).';
    }

    return null;
  };

  const queueOffline = async (payload: CreateIncidentPayload) => {
    const pending: OfflinePendingReport = {
      id: `offline-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      payload,
      evidences: evidences.map((item) => ({
        fileName: item.fileName,
        mimeType: item.mimeType,
        typeCode: item.typeCode,
        blob: item.file,
      })),
      attempts: 0,
    };

    await enqueueOfflineReport(pending);
    await onQueueUpdated();

    setConfirmation({
      mode: 'offline',
      modalityCode,
      evidences: evidences.map((e) => ({
        fileName: e.fileName,
        typeCode: e.typeCode,
        sha256: 'PENDIENTE_SINCRONIZACION',
        status: 'uploaded',
      })),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const payload: CreateIncidentPayload = {
      incidentTimestamp: new Date().toISOString(),
      modalityCode,
      currencyCode,
      demandedAmount: Number(demandedAmount),
      paymentFrequency,
      isAnonymous: isAnonymous ? 'Y' : 'N',
      ...(isAnonymous
        ? {}
        : {
            complainantName: complainantName.trim(),
            complainantDni: complainantDni.trim(),
            complainantPhone: complainantPhone.trim(),
          }),
      ...(suspectAlias.trim() ? { suspectAlias: suspectAlias.trim() } : {}),
      ...(extortionistPhone.trim() ? { extortionistPhone: extortionistPhone.trim() } : {}),
      ...(digitalWalletTag.trim() ? { digitalWalletTag: digitalWalletTag.trim() } : {}),
      longitude,
      latitude,
      streetAddress: streetAddress.trim(),
      narrative: narrative.trim(),
    };

    setSubmitting(true);
    setUploadProgress({
      phase: 'incident',
      currentIndex: 0,
      totalFiles: evidences.length,
      currentFileName: '',
      percent: 15,
    });

    try {
      if (!navigator.onLine) {
        await queueOffline(payload);
        return;
      }

      const created = await createPublicIncident(payload);
      const uploadedSummaries: UploadedEvidenceSummary[] = [];

      for (let i = 0; i < evidences.length; i += 1) {
        const item = evidences[i];
        setUploadProgress({
          phase: 'evidence',
          currentIndex: i + 1,
          totalFiles: evidences.length,
          currentFileName: item.fileName,
          percent: 0,
        });

        try {
          const res = await uploadIncidentEvidence(
            created.trackingCode,
            item.file,
            item.fileName,
            item.typeCode,
            (pct) => {
              setUploadProgress({
                phase: 'evidence',
                currentIndex: i + 1,
                totalFiles: evidences.length,
                currentFileName: item.fileName,
                percent: pct,
              });
            }
          );

          uploadedSummaries.push({
            fileName: item.fileName,
            typeCode: item.typeCode,
            sha256: extractSha256(res),
            status: 'uploaded',
          });
        } catch (evErr) {
          uploadedSummaries.push({
            fileName: item.fileName,
            typeCode: item.typeCode,
            sha256: 'ERROR_CARGA',
            status: 'error',
            errorMessage: evErr instanceof Error ? evErr.message : 'Fallo al subir archivo',
          });
        }
      }

      const savedRecord: SavedReportRecord = {
        trackingCode: created.trackingCode,
        modalityCode,
        stationName: created.stationName,
        sectorName: created.sectorName,
        sectorCode: created.sectorCode,
        demandedAmount: payload.demandedAmount,
        currencyCode: payload.currencyCode,
        isAnonymous: payload.isAnonymous,
        createdAt: new Date().toISOString(),
        evidenceHashes: uploadedSummaries
          .filter((e) => e.status === 'uploaded')
          .map((e) => ({
            fileName: e.fileName,
            typeCode: e.typeCode,
            sha256: e.sha256,
          })),
      };

      onReportSaved(savedRecord);
      setConfirmation({
        mode: 'online',
        incident: created,
        modalityCode,
        evidences: uploadedSummaries,
      });
    } catch (err) {
      if (err instanceof NetworkOfflineError) {
        await queueOffline(payload);
      } else if (err instanceof ApiHttpError) {
        setFormError(err.message);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setFormError('Ocurrió un error al procesar la denuncia. Intenta nuevamente.');
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  // Confirmation Screen (Online or Offline Queued)
  if (confirmation) {
    const modalityMeta = MODALITY_MAP[confirmation.modalityCode];

    if (confirmation.mode === 'offline') {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-500/40 bg-amber-950/25 p-5 space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
              <WifiOff className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-extrabold text-amber-200">
              Denuncia Guardada en Cola Segura
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              No hay conexión con la central en este momento. Tu denuncia y sus{' '}
              <strong>{confirmation.evidences.length}</strong> archivo(s) de evidencia quedaron cifrados localmente en tu teléfono y se enviarán automáticamente apenas recuperes señal.
            </p>
          </div>

          <button
            type="button"
            onClick={resetForm}
            className="w-full rounded-xl bg-cyan-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            Registrar Otra Denuncia
          </button>
        </div>
      );
    }

    const inc = confirmation.incident!;
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-emerald-950/40 to-slate-900 p-5 space-y-4 shadow-xl">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="text-lg font-extrabold text-white">
              Denuncia Registrada con Éxito
            </h2>
            <p className="text-xs text-slate-300">
              {modalityMeta.label}
            </p>
          </div>

          {/* Tracking Code Box */}
          <div className="rounded-xl border border-cyan-500/40 bg-slate-950/90 p-3.5 text-center space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              Código Único de Seguimiento
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-2xl font-black tracking-wide text-white">
                {inc.trackingCode}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCode(inc.trackingCode)}
                className="rounded-lg bg-slate-800 p-2 text-cyan-300 ring-1 ring-slate-700 hover:bg-slate-700"
                title="Copiar código"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Guardado automáticamente en <strong>Mis Reportes</strong> de este dispositivo.
            </p>
          </div>

          {/* Spatial Jurisdiction Assignment */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-cyan-300 font-semibold">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Asignación Espacial Automática (Oracle Spatial)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5 text-slate-300 pl-6">
              <p>
                <strong className="text-slate-100">Comisaría PNP:</strong> {inc.stationName}
              </p>
              <p>
                <strong className="text-slate-100">Cuadrante / Sector:</strong> {inc.sectorName}{' '}
                {inc.sectorCode ? (
                  <span className="font-mono text-[11px] text-cyan-400">({inc.sectorCode})</span>
                ) : null}
              </p>
            </div>
          </div>

          {/* SHA-256 Evidence Hashes */}
          {confirmation.evidences.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <FileCheck2 className="h-4 w-4 shrink-0" />
                <span>Evidencias Custodiadas (SHA-256)</span>
              </div>
              <div className="space-y-2">
                {confirmation.evidences.map((ev, idx) => (
                  <div
                    key={`${ev.fileName}-${idx}`}
                    className="rounded-lg bg-slate-900/90 p-2.5 text-[11px] ring-1 ring-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-slate-200">{ev.fileName}</span>
                      <span
                        className={
                          ev.status === 'uploaded' ? 'text-emerald-400 font-semibold' : 'text-rose-400'
                        }
                      >
                        {ev.status === 'uploaded' ? 'Verificado' : 'Error'}
                      </span>
                    </div>
                    {ev.status === 'uploaded' ? (
                      <p className="mt-1 break-all font-mono text-[10px] text-slate-400">
                        SHA-256: {ev.sha256}
                      </p>
                    ) : (
                      <p className="mt-1 text-rose-300">{ev.errorMessage}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onTrackCode(inc.trackingCode)}
            className="rounded-xl bg-cyan-500 py-3 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            Ver Seguimiento
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="rounded-xl bg-slate-800 py-3 text-xs font-bold text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-700"
          >
            Nueva Denuncia
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-4">
      {formError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/50 bg-rose-950/40 p-3.5 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* 1. Modality Selector */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
            Paso 1 de 5
          </span>
          <h2 className="text-sm font-bold text-white">Modalidad de Extorsión</h2>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {EXTORTION_MODALITIES.map((mod) => {
            const selected = modalityCode === mod.code;
            return (
              <button
                key={mod.code}
                type="button"
                onClick={() => setModalityCode(mod.code)}
                className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition active:scale-[0.99] ${
                  selected
                    ? `${mod.borderClass} ring-1 ring-cyan-400/50 shadow-md`
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: mod.dotColor }}
                    />
                    <span className="text-xs font-bold text-slate-100 truncate">
                      {mod.label}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${mod.badgeClass}`}
                  >
                    {mod.severity}
                  </span>
                </div>
                <p className="text-[11px] leading-snug text-slate-400 pl-4.5">
                  {mod.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Anonymous Protection Switch */}
      <section
        className={`rounded-2xl border p-4 space-y-3 transition ${
          isAnonymous
            ? 'border-emerald-500/45 bg-emerald-950/20'
            : 'border-slate-800 bg-slate-900/75'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isAnonymous
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'bg-slate-800 text-cyan-400'
              }`}
            >
              {isAnonymous ? <Lock className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
            </div>
            <div>
              <h2 className="text-xs font-bold text-white leading-snug">
                Denuncia Anónima Protegida (Cifrado AES-256 en Oracle)
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {isAnonymous
                  ? 'Identidad oculta. Cero datos personales registrados.'
                  : 'Tus datos personales serán cifrados con llave AES-256.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isAnonymous}
            onClick={() => setIsAnonymous((prev) => !prev)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              isAnonymous ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                isAnonymous ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {isAnonymous ? (
          <div className="rounded-xl border border-emerald-500/30 bg-slate-950/75 p-3 text-[11px] leading-relaxed text-emerald-100/90 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Resguardo de Vida y Blindaje Forense</span>
            </div>
            <p className="text-slate-300">
              En modo anónimo no se almacena tu nombre, DNI ni teléfono. Además, Oracle{' '}
              <code className="text-emerald-300">DBMS_CRYPTO</code> (AES-256) y{' '}
              <code className="text-emerald-300">DBMS_FGA</code> (Auditoría de Grano Fino) protegen los expedientes sensibles registrando cualquier consulta no autorizada para proteger la integridad del denunciante.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            <p className="flex items-center gap-1.5 text-[11px] text-cyan-300">
              <Shield className="h-3.5 w-3.5 shrink-0" />
              Cifrado AES-256 en Oracle al momento del registro.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Nombre completo <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={complainantName}
                onChange={(e) => setComplainantName(e.target.value)}
                placeholder="Ej. María Elena Quispe Torres"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  DNI (8 dígitos) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={8}
                  value={complainantDni}
                  onChange={(e) => setComplainantDni(e.target.value.replace(/\D/g, ''))}
                  placeholder="45871234"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Celular <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  maxLength={15}
                  value={complainantPhone}
                  onChange={(e) => setComplainantPhone(e.target.value)}
                  placeholder="987654321"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Financial Demand & Suspect Intel */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
            Paso 3 de 5
          </span>
          <h2 className="text-sm font-bold text-white">Exigencia Económica y Datos del Emisor</h2>
        </div>

        <div className="grid grid-cols-5 gap-2">
          <div className="col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-300">Moneda</label>
            <select
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.code}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-3">
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Monto exigido <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="0.01"
              inputMode="decimal"
              value={demandedAmount}
              onChange={(e) => setDemandedAmount(e.target.value)}
              placeholder="1500"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Frecuencia de cobro</label>
          <div className="grid grid-cols-4 gap-1.5">
            {PAYMENT_FREQUENCIES.map((freq) => {
              const active = paymentFrequency === freq.code;
              return (
                <button
                  key={freq.code}
                  type="button"
                  onClick={() => setPaymentFrequency(freq.code)}
                  className={`rounded-lg py-2 text-xs font-semibold transition ring-1 ${
                    active
                      ? 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/60'
                      : 'bg-slate-950/80 text-slate-400 ring-slate-800 hover:text-slate-200'
                  }`}
                >
                  {freq.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Alias o Banda del extorsionador
            </label>
            <input
              type="text"
              value={suspectAlias}
              onChange={(e) => setSuspectAlias(e.target.value)}
              placeholder="Ej. Los Injertos del Puerto / El Chato"
              maxLength={100}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Teléfono emisor de amenazas
            </label>
            <input
              type="tel"
              value={extortionistPhone}
              onChange={(e) => setExtortionistPhone(e.target.value)}
              placeholder="Ej. +51 999 888 777"
              maxLength={30}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Billetera Digital / Cuenta exigida (Yape / Plin / CCI)
          </label>
          <input
            type="text"
            value={digitalWalletTag}
            onChange={(e) => setDigitalWalletTag(e.target.value)}
            placeholder="Ej. 987123456 (Yape) o BCP 191-..."
            maxLength={100}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </section>

      {/* 4. GPS & Interactive Map */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
            Paso 4 de 5
          </span>
          <h2 className="text-sm font-bold text-white">Ubicación GPS y Relato</h2>
        </div>

        <LocationPicker
          longitude={longitude}
          latitude={latitude}
          streetAddress={streetAddress}
          narrative={narrative}
          onCoordsChange={(lon, lat) => {
            setLongitude(lon);
            setLatitude(lat);
          }}
          onAddressChange={setStreetAddress}
          onNarrativeChange={setNarrative}
        />
      </section>

      {/* 5. Multimedia Evidence */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
            Paso 5 de 5
          </span>
          <h2 className="text-sm font-bold text-white">Evidencia Multimedia (Opcional)</h2>
        </div>

        <EvidenceUploader items={evidences} onChange={setEvidences} />
      </section>

      {/* Upload Progress Indicator */}
      {submitting && uploadProgress && (
        <div className="rounded-2xl border border-cyan-500/40 bg-cyan-950/30 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-semibold text-cyan-200">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              {uploadProgress.phase === 'incident'
                ? 'Registrando denuncia y calculando cuadrante espacial...'
                : `Subiendo evidencia ${uploadProgress.currentIndex} de ${uploadProgress.totalFiles}: ${uploadProgress.currentFileName}`}
            </span>
            <span className="font-mono text-cyan-300">{uploadProgress.percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all duration-200"
              style={{ width: `${uploadProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {/* Submit CTA */}
      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-950/50 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Enviando a Sentinel-Pol...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Enviar Denuncia Segura ({evidences.length} prueba{evidences.length === 1 ? '' : 's'})
          </>
        )}
      </button>
    </form>
  );
}
