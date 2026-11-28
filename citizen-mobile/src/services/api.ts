import type {
  CreateIncidentPayload,
  CreateIncidentResponse,
  EvidenceTypeCode,
  EvidenceUploadResponse,
  TrackIncidentResponse,
} from '../types/incident';

export class NetworkOfflineError extends Error {
  constructor(message = 'Sin conexión de red disponible.') {
    super(message);
    this.name = 'NetworkOfflineError';
  }
}

export class ApiHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

const API_BASE = '/api/v1/public';

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string | string[]; error?: string };
    if (Array.isArray(data.message)) {
      return data.message.join('. ');
    }
    if (typeof data.message === 'string' && data.message.trim().length > 0) {
      return data.message;
    }
    if (typeof data.error === 'string' && data.error.trim().length > 0) {
      return data.error;
    }
  } catch {
    // Response is not JSON
  }
  return `Error del servidor (${response.status})`;
}

export async function createPublicIncident(
  payload: CreateIncidentPayload
): Promise<CreateIncidentResponse> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new NetworkOfflineError('Dispositivo sin conexión a Internet.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/incidents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    throw new NetworkOfflineError(
      err instanceof Error ? `Error de red: ${err.message}` : 'Error de red al contactar al servidor.'
    );
  }

  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504) {
      throw new NetworkOfflineError(`Servicio temporalmente inalcanzable (${response.status}).`);
    }
    const msg = await extractErrorMessage(response);
    throw new ApiHttpError(response.status, msg);
  }

  return (await response.json()) as CreateIncidentResponse;
}

export function extractSha256(res: EvidenceUploadResponse): string {
  return (
    res.sha256 ||
    res.fileHash ||
    res.integrityHash ||
    res.hash ||
    'PENDIENTE_VERIFICACION'
  );
}

export function uploadIncidentEvidence(
  trackingCode: string,
  file: Blob,
  fileName: string,
  typeCode: EvidenceTypeCode,
  onProgress?: (percent: number) => void
): Promise<EvidenceUploadResponse> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return Promise.reject(new NetworkOfflineError('Sin conexión para subir evidencia.'));
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file, fileName);
    formData.append('typeCode', typeCode);

    xhr.open('POST', `${API_BASE}/incidents/${encodeURIComponent(trackingCode)}/evidence`, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as EvidenceUploadResponse;
          resolve(parsed);
        } catch {
          resolve({ typeCode, fileName });
        }
        return;
      }

      if (xhr.status >= 502 && xhr.status <= 504) {
        reject(new NetworkOfflineError(`Gateway no disponible (${xhr.status}).`));
        return;
      }

      let message = `No se pudo subir la evidencia (${xhr.status})`;
      try {
        const errJson = JSON.parse(xhr.responseText) as { message?: string | string[] };
        if (Array.isArray(errJson.message)) {
          message = errJson.message.join('. ');
        } else if (typeof errJson.message === 'string') {
          message = errJson.message;
        }
      } catch {
        // Ignore parse error
      }
      reject(new ApiHttpError(xhr.status, message));
    };

    xhr.onerror = () => {
      reject(new NetworkOfflineError('Fallo de conexión al subir el archivo de evidencia.'));
    };

    xhr.ontimeout = () => {
      reject(new NetworkOfflineError('Tiempo de espera agotado al subir la evidencia.'));
    };

    xhr.timeout = 90000;
    xhr.send(formData);
  });
}

export async function trackPublicIncident(trackingCode: string): Promise<TrackIncidentResponse> {
  const cleanCode = trackingCode.trim().toUpperCase();
  if (!cleanCode) {
    throw new ApiHttpError(400, 'Ingresa un código de seguimiento válido.');
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new NetworkOfflineError('Sin conexión para consultar el estado del expediente.');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/incidents/track/${encodeURIComponent(cleanCode)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new NetworkOfflineError('No se pudo conectar con la central Sentinel-Pol.');
  }

  if (!response.ok) {
    const msg = await extractErrorMessage(response);
    throw new ApiHttpError(response.status, msg);
  }

  return (await response.json()) as TrackIncidentResponse;
}
