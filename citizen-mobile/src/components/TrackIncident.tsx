import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSearch,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { LIFECYCLE_MAP, LIFECYCLE_STEPS, MODALITY_MAP } from '../constants/catalogs';
import { ApiHttpError, NetworkOfflineError, trackPublicIncident } from '../services/api';
import type { SavedReportRecord, TrackIncidentResponse } from '../types/incident';

interface TrackIncidentProps {
  myReports: SavedReportRecord[];
  initialTrackingCode?: string | null;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function TrackIncident({ myReports, initialTrackingCode }: TrackIncidentProps) {
  const [query, setQuery] = useState(initialTrackingCode ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [incident, setIncident] = useState<TrackIncidentResponse | null>(null);

  const performLookup = async (code: string) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return;

    setQuery(normalized);
    setLoading(true);
    setError(null);

    try {
      const data = await trackPublicIncident(normalized);
      setIncident(data);
    } catch (err) {
      setIncident(null);
      if (err instanceof NetworkOfflineError) {
        setError(err.message);
      } else if (err instanceof ApiHttpError) {
        setError(
          err.status === 404
            ? `No se encontró ningún expediente con el código ${normalized}.`
            : err.message
        );
      } else {
        setError('Error inesperado al consultar el expediente.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTrackingCode) {
      void performLookup(initialTrackingCode);
    }
  }, [initialTrackingCode]);

  const currentStepId = incident ? (LIFECYCLE_MAP[incident.statusCode]?.id ?? 1) : 0;
  const modalityMeta = incident ? MODALITY_MAP[incident.modalityCode] : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-100">Seguimiento de Denuncia</h2>
          <p className="text-xs text-slate-400">
            Consulta el avance oficial de tu expediente sin exponer datos personales.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performLookup(query);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value.toUpperCase())}
              placeholder="Ej. INC-2026-000001"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2.5 pl-9 pr-3 font-mono text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
          </button>
        </form>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5 text-xs text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Incident Status Details */}
      {incident && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-cyan-500/35 bg-slate-900/90 p-4 space-y-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-400">
                  Código Oficial de Seguimiento
                </p>
                <p className="font-mono text-lg font-extrabold text-white">
                  {incident.trackingCode}
                </p>
              </div>
              <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-300 ring-1 ring-cyan-500/40">
                {incident.statusName || LIFECYCLE_MAP[incident.statusCode]?.label || incident.statusCode}
              </span>
            </div>

            {modalityMeta && (
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${modalityMeta.badgeClass}`}
                >
                  {modalityMeta.label}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 rounded-xl bg-slate-950/70 p-3 text-xs text-slate-300 ring-1 ring-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong className="text-slate-200">Comisaría:</strong> {incident.stationName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-cyan-400" />
                <span>
                  <strong className="text-slate-200">Sector:</strong> {incident.sectorName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  <strong className="text-slate-200">Fecha del hecho:</strong>{' '}
                  {formatDateTime(incident.incidentTimestamp)}
                </span>
              </div>
            </div>
          </div>

          {/* 6-Step Lifecycle Stepper */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              Ciclo de Vida del Expediente (6 Fases)
            </h3>

            <div className="space-y-3">
              {LIFECYCLE_STEPS.map((step, index) => {
                const isDone = step.id < currentStepId;
                const isCurrent = step.id === currentStepId;
                const isLast = index === LIFECYCLE_STEPS.length - 1;

                return (
                  <div key={step.code} className="relative flex gap-3">
                    {!isLast && (
                      <div
                        className={`absolute left-[13px] top-7 h-[calc(100%-6px)] w-0.5 ${
                          isDone ? 'bg-emerald-500/70' : 'bg-slate-800'
                        }`}
                      />
                    )}

                    <div
                      className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2 ${
                        isDone
                          ? 'bg-emerald-500 text-slate-950 ring-emerald-400/50'
                          : isCurrent
                            ? 'bg-cyan-500 text-slate-950 ring-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.7)]'
                            : 'bg-slate-900 text-slate-500 ring-slate-700'
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="h-4 w-4" /> : step.id}
                    </div>

                    <div className="pb-2">
                      <p
                        className={`text-xs font-semibold ${
                          isCurrent
                            ? 'text-cyan-300'
                            : isDone
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-[11px] leading-relaxed text-slate-400">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Official Precinct Log */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              Bitácora Oficial de la Comisaría
            </h3>
            {incident.statusHistory && incident.statusHistory.length > 0 ? (
              <div className="space-y-2.5">
                {incident.statusHistory.map((entry, idx) => {
                  const statusMeta = LIFECYCLE_MAP[entry.newStatus];
                  return (
                    <div
                      key={`${entry.timestamp}-${idx}`}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-cyan-300">
                          {statusMeta?.label ?? entry.newStatus}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      {entry.reason && (
                        <p className="mt-1 text-slate-300 leading-relaxed">{entry.reason}</p>
                      )}
                      {entry.officerName && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Registrado por: {entry.officerName}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Aún no hay anotaciones adicionales en la bitácora.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Saved Reports on this Device */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Mis Reportes en este Teléfono
          </h3>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
            {myReports.length}
          </span>
        </div>

        {myReports.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-5 text-center text-xs text-slate-500">
            <FileSearch className="h-7 w-7 text-slate-600" />
            <p>Aún no has enviado denuncias desde este dispositivo.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {myReports.map((item) => {
              const mod = MODALITY_MAP[item.modalityCode];
              return (
                <button
                  key={item.trackingCode}
                  type="button"
                  onClick={() => void performLookup(item.trackingCode)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-left transition hover:border-cyan-500/50 active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-cyan-300">
                      {item.trackingCode}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-200">
                    {mod?.shortLabel ?? item.modalityCode} • {item.stationName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Sector: {item.sectorName} • {item.evidenceHashes.length} evidencia(s)
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
