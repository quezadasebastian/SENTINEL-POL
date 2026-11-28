import type {
  CurrencyCode,
  EvidenceTypeCode,
  IncidentStatusCode,
  ModalityCode,
  PaymentFrequency,
  SeverityLevel,
} from '../types/incident';

export interface ModalityMeta {
  code: ModalityCode;
  label: string;
  shortLabel: string;
  description: string;
  severity: SeverityLevel;
  badgeClass: string;
  borderClass: string;
  dotColor: string;
}

export const EXTORTION_MODALITIES: ModalityMeta[] = [
  {
    code: 'BUSINESS_PROTECTION_RACKET',
    label: 'Cobro de Cupos a Negocios / Obras',
    shortLabel: 'Cupos a Negocios',
    description: 'Exigencia periódica por "seguridad" o "chaleco" a bodegas, restaurantes u obras.',
    severity: 'ALTA',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    borderClass: 'border-rose-500/50 bg-rose-950/25',
    dotColor: '#f43f5e',
  },
  {
    code: 'GOTA_A_GOTA_LOAN',
    label: 'Préstamos Usureros "Gota a Gota"',
    shortLabel: 'Gota a Gota',
    description: 'Cobranza violenta o amenazas por préstamos informales con intereses diarios.',
    severity: 'ALTA',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    borderClass: 'border-purple-500/50 bg-purple-950/25',
    dotColor: '#a855f7',
  },
  {
    code: 'PHONE_EXTORTION',
    label: 'Extorsión Telefónica / WhatsApp',
    shortLabel: 'Telefónica / WhatsApp',
    description: 'Mensajes, audios o llamadas amenazantes exigiendo transferencias Yape/Plin.',
    severity: 'MEDIA',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    borderClass: 'border-amber-500/50 bg-amber-950/25',
    dotColor: '#f59e0b',
  },
  {
    code: 'TRANSIT_HUB_FEE',
    label: 'Cupos en Paraderos / Transporte',
    shortLabel: 'Paraderos / Transporte',
    description: 'Cobro ilegal de tarifas por ruta, paradero a mototaxis, combis o colectivos.',
    severity: 'ALTA',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    borderClass: 'border-orange-500/50 bg-orange-950/25',
    dotColor: '#f97316',
  },
  {
    code: 'EXPLOSIVE_ATTACK',
    label: 'Atentado con Artefacto Explosivo',
    shortLabel: 'Artefacto Explosivo',
    description: 'Detonación o colocación de dinamita, granadas o artefactos incendiarios.',
    severity: 'CRÍTICA',
    badgeClass: 'bg-red-600/20 text-red-200 border-red-500/60',
    borderClass: 'border-red-500/60 bg-red-950/35',
    dotColor: '#ef4444',
  },
  {
    code: 'PHYSICAL_HARASSMENT',
    label: 'Amedrentamiento / Disparos a Fachada',
    shortLabel: 'Disparos / Acoso',
    description: 'Balaceras intimidatorias, seguimiento presencial o entrega de cartas/balas.',
    severity: 'CRÍTICA',
    badgeClass: 'bg-red-500/20 text-red-300 border-red-500/50',
    borderClass: 'border-red-500/50 bg-red-950/30',
    dotColor: '#dc2626',
  },
];

export const MODALITY_MAP: Record<ModalityCode, ModalityMeta> = Object.fromEntries(
  EXTORTION_MODALITIES.map((item) => [item.code, item])
) as Record<ModalityCode, ModalityMeta>;

export const CURRENCY_OPTIONS: Array<{ code: CurrencyCode; symbol: string; label: string }> = [
  { code: 'PEN', symbol: 'S/', label: 'Soles (PEN)' },
  { code: 'USD', symbol: '$', label: 'Dólares (USD)' },
  { code: 'EUR', symbol: '€', label: 'Euros (EUR)' },
];

export const PAYMENT_FREQUENCIES: Array<{ code: PaymentFrequency; label: string }> = [
  { code: 'DAILY', label: 'Diario' },
  { code: 'WEEKLY', label: 'Semanal' },
  { code: 'MONTHLY', label: 'Mensual' },
  { code: 'ONE_TIME', label: 'Pago Único' },
];

export const EVIDENCE_TYPES: Array<{ code: EvidenceTypeCode; label: string }> = [
  { code: 'CHAT_SCREENSHOT', label: 'Captura de Chat / WhatsApp' },
  { code: 'AUDIO_RECORDING', label: 'Nota de Voz / Audio' },
  { code: 'VOUCHER_IMAGE', label: 'Voucher Yape / Plin / Banco' },
  { code: 'CCTV_FOOTAGE', label: 'Video / Cámara de Seguridad' },
  { code: 'BALLISTIC_REPORT', label: 'Foto de Casquillos / Panfleto' },
];

export interface LifecycleStepMeta {
  id: number;
  code: IncidentStatusCode;
  label: string;
  description: string;
}

export const LIFECYCLE_STEPS: LifecycleStepMeta[] = [
  {
    id: 1,
    code: 'REGISTERED',
    label: 'Ingresado al Sistema',
    description: 'Denuncia registrada y georreferenciada por cuadrante espacial PNP.',
  },
  {
    id: 2,
    code: 'PRECINCT_VALIDATED',
    label: 'Validado por Guardia',
    description: 'Oficial de Guardia de la comisaría revisó la alerta y evidencias.',
  },
  {
    id: 3,
    code: 'UNDER_INVESTIGATION',
    label: 'Investigación Activa',
    description: 'Detective asignado analiza rastros financieros, teléfonos y cámaras.',
  },
  {
    id: 4,
    code: 'INTERVENTION_SCHEDULED',
    label: 'Operativo Programado',
    description: 'Patrullaje táctico o intervención policial coordinada en el sector.',
  },
  {
    id: 5,
    code: 'REFERRED_TO_PROSECUTOR',
    label: 'Derivado a Fiscalía',
    description: 'Expediente y pruebas con hash SHA-256 remitidos al Ministerio Público.',
  },
  {
    id: 6,
    code: 'ARCHIVED_RESOLVED',
    label: 'Concluido / Resuelto',
    description: 'Caso cerrado tras intervención, captura o disposición fiscal.',
  },
];

export const LIFECYCLE_MAP: Record<IncidentStatusCode, LifecycleStepMeta> = Object.fromEntries(
  LIFECYCLE_STEPS.map((step) => [step.code, step])
) as Record<IncidentStatusCode, LifecycleStepMeta>;

export interface QuickLocationPreset {
  id: string;
  label: string;
  district: string;
  longitude: number;
  latitude: number;
  sampleAddress: string;
}

export const QUICK_LOCATIONS: QuickLocationPreset[] = [
  {
    id: 'callao',
    label: 'Callao Puerto',
    district: 'Callao',
    longitude: -77.1432,
    latitude: -12.0578,
    sampleAddress: 'Jr. Miller 342, Puerto del Callao',
  },
  {
    id: 'brena',
    label: 'Breña / Alfonso Ugarte',
    district: 'Breña / Lima Centro',
    longitude: -77.0435,
    latitude: -12.0568,
    sampleAddress: 'Av. Alfonso Ugarte cdra. 9, Breña',
  },
  {
    id: 'miraflores',
    label: 'Miraflores',
    district: 'Miraflores',
    longitude: -77.0298,
    latitude: -12.1191,
    sampleAddress: 'Av. José Larco 450, Miraflores',
  },
  {
    id: 'smp',
    label: 'SMP',
    district: 'San Martín de Porres',
    longitude: -77.0604,
    latitude: -12.0235,
    sampleAddress: 'Av. Perú cdra. 24, San Martín de Porres',
  },
];
