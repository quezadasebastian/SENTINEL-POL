import {
  AlertTriangle,
  Database,
  FileWarning,
  Lock,
  MessageSquareWarning,
  PhoneCall,
  Receipt,
  Shield,
} from 'lucide-react';

export function SafetyGuide() {
  return (
    <div className="space-y-4">
      {/* Emergency Dialers */}
      <div className="rounded-2xl border border-rose-500/40 bg-gradient-to-br from-rose-950/60 via-slate-900 to-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40">
            <PhoneCall className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Líneas de Emergencia PNP</h2>
            <p className="text-xs text-rose-200/80">
              Si estás bajo ataque o amenaza inminente, llama de inmediato.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href="tel:105"
            className="flex flex-col items-center justify-center rounded-xl bg-rose-600 px-3 py-3 text-center text-white shadow-lg shadow-rose-950/50 transition hover:bg-rose-500 active:scale-[0.98]"
          >
            <span className="text-xl font-black tracking-tight">105</span>
            <span className="text-[11px] font-medium text-rose-100">Central Emergencias PNP</span>
          </a>

          <a
            href="tel:1818"
            className="flex flex-col items-center justify-center rounded-xl bg-amber-500/20 px-3 py-3 text-center text-amber-200 ring-1 ring-amber-400/50 transition hover:bg-amber-500/30 active:scale-[0.98]"
          >
            <span className="text-xl font-black tracking-tight text-amber-300">1818</span>
            <span className="text-[11px] font-medium">Línea Antiextorsión</span>
          </a>
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
          Protocolo Ciudadano de Preservación de Pruebas
        </h3>

        <div className="space-y-2.5">
          <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <MessageSquareWarning className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                No borres chats, audios ni números emisores
              </h4>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                Conserva las conversaciones de WhatsApp, SMS y notas de voz. Captura pantallas donde se vea el número telefónico real o alias del extorsionador.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <Receipt className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                Registra cuentas Yape, Plin o bancarias
              </h4>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                Si realizaste algún pago bajo coacción o tienes el número de Yape/Plin donde exigen el depósito, adjunta el voucher. Sentinel-Pol cruza billeteras entre comisarías.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                Ante artefactos explosivos o disparos
              </h4>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                No toques cartuchos, cartas amenazantes ni paquetes sospechosos (UDEX). Toma una foto a distancia segura, evacúa a tu familia y marca el 105.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <FileWarning className="h-5 w-5 shrink-0 text-purple-400 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-slate-100">
                Préstamos "Gota a Gota" y apps ilegales
              </h4>
              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                No negocies ni entregues claves o contactos adicionales. Reporta el alias del cobrador y la zona donde opera para patrullaje focalizado.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Cryptographic Custody Info */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2">
        <div className="flex items-center gap-2 text-emerald-300">
          <Shield className="h-4 w-4" />
          <h3 className="text-xs font-bold uppercase tracking-wider">
            Garantía Forense Sentinel-Pol
          </h3>
        </div>
        <div className="space-y-1.5 text-[11px] leading-relaxed text-slate-300">
          <p className="flex items-start gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
            <span>
              <strong>Identidad Cifrada (Oracle DBMS_CRYPTO AES-256):</strong> tus datos personales se almacenan cifrados y auditados con <strong>DBMS_FGA</strong>. En modo anónimo no se registra ningún dato personal.
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Database className="h-3.5 w-3.5 shrink-0 text-cyan-400 mt-0.5" />
            <span>
              <strong>Cadena de Custodia SHA-256:</strong> cada audio, imagen o video recibe un sello criptográfico verificable por el Ministerio Público.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
