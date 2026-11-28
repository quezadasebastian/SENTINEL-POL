export type ModalityCode =
  | 'BUSINESS_PROTECTION_RACKET'
  | 'GOTA_A_GOTA_LOAN'
  | 'PHONE_EXTORTION'
  | 'TRANSIT_HUB_FEE'
  | 'EXPLOSIVE_ATTACK'
  | 'PHYSICAL_HARASSMENT';

export type CurrencyCode = 'PEN' | 'USD' | 'EUR';

export type PaymentFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ONE_TIME';

export type EvidenceTypeCode =
  | 'AUDIO_RECORDING'
  | 'CHAT_SCREENSHOT'
  | 'CCTV_FOOTAGE'
  | 'VOUCHER_IMAGE'
  | 'BALLISTIC_REPORT';

export type IncidentStatusCode =
  | 'REGISTERED'
  | 'PRECINCT_VALIDATED'
  | 'UNDER_INVESTIGATION'
  | 'INTERVENTION_SCHEDULED'
  | 'REFERRED_TO_PROSECUTOR'
  | 'ARCHIVED_RESOLVED';

export type SeverityLevel = 'CRÍTICA' | 'ALTA' | 'MEDIA';

export interface CreateIncidentPayload {
  incidentTimestamp?: string;
  modalityCode: ModalityCode;
  currencyCode: CurrencyCode;
  demandedAmount: number;
  paymentFrequency: PaymentFrequency;
  isAnonymous: 'Y' | 'N';
  complainantName?: string;
  complainantDni?: string;
  complainantPhone?: string;
  suspectAlias?: string;
  extortionistPhone?: string;
  digitalWalletTag?: string;
  longitude: number;
  latitude: number;
  streetAddress: string;
  narrative: string;
}

export interface CreateIncidentResponse {
  incidentId: number;
  trackingCode: string;
  stationId: number;
  stationName: string;
  sectorId: number;
  sectorCode: string;
  sectorName: string;
}

export interface EvidenceUploadResponse {
  evidenceId?: number;
  id?: number;
  typeCode: EvidenceTypeCode;
  fileName?: string;
  sha256?: string;
  fileHash?: string;
  integrityHash?: string;
  hash?: string;
  verified?: boolean;
  url?: string;
}

export interface UploadedEvidenceSummary {
  fileName: string;
  typeCode: EvidenceTypeCode;
  sha256: string;
  status: 'uploaded' | 'error';
  errorMessage?: string;
}

export interface StatusHistoryItem {
  oldStatus: IncidentStatusCode | null;
  newStatus: IncidentStatusCode;
  officerName?: string | null;
  reason?: string | null;
  timestamp: string;
}

export interface TrackIncidentResponse {
  trackingCode: string;
  statusCode: IncidentStatusCode;
  statusName: string;
  modalityCode: ModalityCode;
  stationName: string;
  sectorName: string;
  incidentTimestamp: string;
  statusHistory: StatusHistoryItem[];
}

export interface PendingEvidenceAttachment {
  id: string;
  file: Blob;
  fileName: string;
  mimeType: string;
  size: number;
  typeCode: EvidenceTypeCode;
  previewUrl?: string;
  durationSec?: number;
  isVoiceNote?: boolean;
}

export interface SavedReportRecord {
  trackingCode: string;
  modalityCode: ModalityCode;
  stationName: string;
  sectorName: string;
  sectorCode?: string;
  demandedAmount: number;
  currencyCode: CurrencyCode;
  isAnonymous: 'Y' | 'N';
  createdAt: string;
  evidenceHashes: Array<{
    fileName: string;
    typeCode: EvidenceTypeCode;
    sha256: string;
  }>;
}

export interface OfflinePendingEvidence {
  fileName: string;
  mimeType: string;
  typeCode: EvidenceTypeCode;
  blob: Blob;
}

export interface OfflinePendingReport {
  id: string;
  createdAt: string;
  payload: CreateIncidentPayload;
  evidences: OfflinePendingEvidence[];
  attempts: number;
  lastError?: string;
}
