import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FileText,
  LifeBuoy,
  RefreshCw,
  SearchCheck,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ReportForm } from './components/ReportForm';
import { SafetyGuide } from './components/SafetyGuide';
import { TrackIncident } from './components/TrackIncident';
import {
  createPublicIncident,
  extractSha256,
  NetworkOfflineError,
  uploadIncidentEvidence,
} from './services/api';
import {
  getMyReports,
  getOfflineQueue,
  removeOfflineReport,
  saveMyReport,
  updateOfflineReport,
} from './services/offlineStorage';
import type { OfflinePendingReport, SavedReportRecord } from './types/incident';

type ActiveTab = 'report' | 'track' | 'safety';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('report');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [myReports, setMyReports] = useState<SavedReportRecord[]>(() => getMyReports());
  const [offlineQueue, setOfflineQueue] = useState<OfflinePendingReport[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [selectedTrackCode, setSelectedTrackCode] = useState<string | null>(null);
  const syncingRef = useRef(false);

  const refreshQueue = useCallback(async () => {
    const q = await getOfflineQueue();
    setOfflineQueue(q);
  }, []);

  const syncOfflineReports = useCallback(async () => {
    if (syncingRef.current || !navigator.onLine) return;
    const queue = await getOfflineQueue();
    if (queue.length === 0) {
      setOfflineQueue([]);
      return;
    }

    syncingRef.current = true;
    setSyncingQueue(true);
    setSyncNotice(null);

    let syncedCount = 0;

    for (const item of queue) {
      try {
        const created = await createPublicIncident(item.payload);
        const hashes: SavedReportRecord['evidenceHashes'] = [];

        for (const ev of item.evidences) {
          try {
            const res = await uploadIncidentEvidence(
              created.trackingCode,
              ev.blob,
              ev.fileName,
              ev.typeCode
            );
            hashes.push({
              fileName: ev.fileName,
              typeCode: ev.typeCode,
              sha256: extractSha256(res),
            });
          } catch {
            // Keep incident synced even if one optional attachment failed
          }
        }

        const updatedReports = saveMyReport({
          trackingCode: created.trackingCode,
          modalityCode: item.payload.modalityCode,
          stationName: created.stationName,
          sectorName: created.sectorName,
          sectorCode: created.sectorCode,
          demandedAmount: item.payload.demandedAmount,
          currencyCode: item.payload.currencyCode,
          isAnonymous: item.payload.isAnonymous,
          createdAt: new Date().toISOString(),
          evidenceHashes: hashes,
        });
        setMyReports(updatedReports);
        await removeOfflineReport(item.id);
        syncedCount += 1;
      } catch (err) {
        if (err instanceof NetworkOfflineError) {
          break;
        }
        await updateOfflineReport({
          ...item,
          attempts: item.attempts + 1,
          lastError: err instanceof Error ? err.message : 'Error de sincronización',
        });
      }
    }

    await refreshQueue();
    if (syncedCount > 0) {
      setSyncNotice(
        `${syncedCount} denuncia(s) pendiente(s) sincronizada(s) con Sentinel-Pol.`
      );
    }

    syncingRef.current = false;
    setSyncingQueue(false);
  }, [refreshQueue]);

  useEffect(() => {
    void refreshQueue();
    if (navigator.onLine) {
      void syncOfflineReports();
    }

    const handleOnline = () => {
      setIsOnline(true);
      void syncOfflineReports();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshQueue, syncOfflineReports]);

  const handleReportSaved = (record: SavedReportRecord) => {
    setMyReports(saveMyReport(record));
  };

  const handleTrackCode = (code: string) => {
    setSelectedTrackCode(code);
    setActiveTab('track');
  };

  return (
    <div className="min-h-dvh bg-[#060a13] flex justify-center">
      <div className="relative flex min-h-dvh w-full max-w-md flex-col bg-[#0b1220] shadow-2xl shadow-black/80 ring-1 ring-slate-800/80">
        {/* Top Mobile Header */}
        <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b1220]/95 px-4 py-3 backdrop-blur pt-safe">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/40">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-extrabold tracking-tight text-white leading-none">
                  Sentinel-Pol Ciudadano
                </h1>
                <p className="mt-1 text-[10px] font-medium text-cyan-400/90">
                  Canal Antiextorsión PNP • Lima &amp; Callao
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-300 ring-amber-500/40'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3" /> En línea
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" /> Sin red
                </>
              )}
            </span>
          </div>
        </header>

        {/* Offline Sync Queue Banner */}
        {offlineQueue.length > 0 && (
          <div className="border-b border-amber-500/30 bg-amber-950/40 px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-amber-200">
                <strong>{offlineQueue.length}</strong> denuncia(s) pendiente(s) de envío
              </div>
              <button
                type="button"
                disabled={syncingQueue || !isOnline}
                onClick={() => void syncOfflineReports()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${syncingQueue ? 'animate-spin' : ''}`} />
                {syncingQueue ? 'Sincronizando...' : 'Reintentar sincronización'}
              </button>
            </div>
          </div>
        )}

        {syncNotice && (
          <div className="border-b border-emerald-500/30 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-200 flex items-center justify-between">
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="text-[11px] font-bold text-emerald-300 underline"
            >
              OK
            </button>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto px-4 py-4 pb-24">
          {activeTab === 'report' && (
            <ReportForm
              onReportSaved={handleReportSaved}
              onQueueUpdated={refreshQueue}
              onTrackCode={handleTrackCode}
            />
          )}

          {activeTab === 'track' && (
            <TrackIncident
              myReports={myReports}
              initialTrackingCode={selectedTrackCode}
            />
          )}

          {activeTab === 'safety' && <SafetyGuide />}
        </main>

        {/* Fixed Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 z-30 w-full max-w-md border-t border-slate-800/90 bg-[#0b1220]/95 backdrop-blur pb-safe">
          <div className="grid grid-cols-3">
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                activeTab === 'report'
                  ? 'text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText
                className={`h-5 w-5 ${activeTab === 'report' ? 'text-cyan-400' : ''}`}
              />
              <span>Reportar</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('track')}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                activeTab === 'track'
                  ? 'text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SearchCheck
                className={`h-5 w-5 ${activeTab === 'track' ? 'text-cyan-400' : ''}`}
              />
              <span>Seguimiento</span>
              {myReports.length > 0 && (
                <span className="absolute right-6 top-1.5 rounded-full bg-cyan-500/20 px-1.5 text-[9px] font-bold text-cyan-300 ring-1 ring-cyan-500/40">
                  {myReports.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('safety')}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                activeTab === 'safety'
                  ? 'text-rose-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LifeBuoy
                className={`h-5 w-5 ${activeTab === 'safety' ? 'text-rose-400' : ''}`}
              />
              <span>Ayuda / Emergencia</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default App;
