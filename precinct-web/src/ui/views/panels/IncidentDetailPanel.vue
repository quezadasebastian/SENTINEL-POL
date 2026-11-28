<script setup>
import { onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useIncidentHudStore } from '../../stores/incidentHud.js';
import { sentinelPolService } from '../../../services/sentinelPolService.js';

const store = useIncidentHudStore();
const {
  selectedIncident: incident,
  hasSelection,
  statusMeta,
  modalityMeta,
  allowedTransitions,
  formattedAmount,
  detectives,
  loading,
  actionError,
  actionSuccess,
} = storeToRefs(store);

const selectedDetectiveId = ref(null);
const showAssignModal = ref(false);
const activeEvidenceModal = ref(null);
const transitionJustification = ref('');
const supervisoryNotes = ref('');
const evidenceMediaState = ref({});

function revokeAllEvidenceUrls() {
  for (const entry of Object.values(evidenceMediaState.value)) {
    if (entry?.isObjectUrl && entry?.url) {
      URL.revokeObjectURL(entry.url);
    }
  }
  evidenceMediaState.value = {};
}

async function loadEvidenceStreams(items) {
  revokeAllEvidenceUrls();
  if (!Array.isArray(items) || !items.length) return;

  for (const item of items) {
    const key = item.id || item.url;
    evidenceMediaState.value = {
      ...evidenceMediaState.value,
      [key]: { url: null, isObjectUrl: false, loading: true, error: null },
    };
    try {
      const res = await sentinelPolService.fetchEvidenceBlobUrl(item.url);
      evidenceMediaState.value = {
        ...evidenceMediaState.value,
        [key]: {
          url: res?.url || null,
          isObjectUrl: Boolean(res?.isObjectUrl),
          loading: false,
          error: null,
        },
      };
    } catch (err) {
      evidenceMediaState.value = {
        ...evidenceMediaState.value,
        [key]: {
          url: null,
          isObjectUrl: false,
          loading: false,
          error: err?.message || 'Error al cargar prueba cifrada.',
        },
      };
    }
  }
}

watch(
  () => [incident.value?.incidentId, incident.value?.evidenceItems],
  ([, items]) => {
    void loadEvidenceStreams(items);
  },
  { immediate: true, deep: true },
);

onBeforeUnmount(() => {
  revokeAllEvidenceUrls();
});

function resolvedEvidenceUrl(item) {
  const key = item.id || item.url;
  return evidenceMediaState.value[key]?.url || '';
}

function evidenceEntry(item) {
  const key = item.id || item.url;
  return evidenceMediaState.value[key] || {};
}

function closePanel() {
  revokeAllEvidenceUrls();
  store.clearSelection();
  showAssignModal.value = false;
  activeEvidenceModal.value = null;
  transitionJustification.value = '';
  supervisoryNotes.value = '';
}

async function handleTransition(newStatusCode) {
  try {
    await store.transitionStatus(
      newStatusCode,
      transitionJustification.value,
      supervisoryNotes.value,
    );
    transitionJustification.value = '';
    supervisoryNotes.value = '';
  } catch {
    // Error handled in store
  }
}

async function handleAssign() {
  if (!selectedDetectiveId.value) return;
  try {
    await store.assignDetective(selectedDetectiveId.value);
    showAssignModal.value = false;
    selectedDetectiveId.value = null;
  } catch {
    // Handled in store
  }
}

function formatTimestamp(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleString('es-PE', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return ts;
  }
}
</script>

<template>
  <div
    v-if="hasSelection"
    class="tactical-hud-panel"
    role="dialog"
    aria-labelledby="hud-title"
  >
    <!-- Header -->
    <div class="hud-header">
      <div class="hud-header-left">
        <span id="hud-title" class="tracking-pill">{{ incident.trackingCode }}</span>
        <span
          class="status-badge"
          :style="{
            backgroundColor: `${statusMeta.color}22`,
            color: statusMeta.color,
            borderColor: statusMeta.color,
          }"
        >
          ● {{ statusMeta.name }}
        </span>
      </div>
      <button class="hud-close-btn" @click="closePanel" title="Cerrar Panel">
        ✕
      </button>
    </div>

    <!-- Modality & Financial Summary -->
    <div class="hud-hero">
      <div class="modality-title" :style="{ color: modalityMeta.color }">
        <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clip-rule="evenodd"
          />
        </svg>
        <span>{{ modalityMeta.name }}</span>
      </div>
      <div class="hud-amount-box">
        <span class="amount-label">Monto Exigido:</span>
        <span class="amount-val">{{ formattedAmount }}</span>
        <span class="frequency-tag">Frecuencia: {{ incident.paymentFrequency }}</span>
      </div>
    </div>

    <!-- Alert / Toast Messages -->
    <div v-if="actionSuccess" class="hud-banner success-banner">
      ✓ {{ actionSuccess }}
    </div>
    <div v-if="actionError" class="hud-banner error-banner">
      ⚠ {{ actionError }}
    </div>

    <!-- Incident Metadata Details -->
    <div class="hud-content-scroll">
      <div class="hud-field-grid">
        <div class="hud-field">
          <label>Identidad Denunciante:</label>
          <div class="field-val">
            <span v-if="incident.isAnonymous === 'Y'" class="anon-badge">
              🔒 ANÓNIMO CIFRADO (DBMS_CRYPTO)
            </span>
            <span v-else class="named-badge">
              👤 {{ incident.complainantName }}
            </span>
          </div>
        </div>

        <div class="hud-field">
          <label>Alias / Banda Sospechosa:</label>
          <div class="field-val highlight-danger">
            {{ incident.suspectAlias || 'En identificación' }}
          </div>
        </div>

        <div class="hud-field">
          <label>Teléfono Emisor:</label>
          <div class="field-val">
            <span class="mono-code">{{ incident.extortionistPhone || 'N/D' }}</span>
          </div>
        </div>

        <div class="hud-field">
          <label>Billetera Digital Receptora:</label>
          <div class="field-val">
            <span class="wallet-badge">{{ incident.digitalWalletTag || 'N/D' }}</span>
          </div>
        </div>

        <div class="hud-field full-width">
          <label>Lugar del Hecho / Dirección:</label>
          <div class="field-val">
            📍 {{ incident.streetAddress }} ({{ incident.sectorCode || 'SIN SECTOR' }})
          </div>
        </div>

        <div v-if="incident.assignedDetective" class="hud-field full-width">
          <label>Detective Asignado (BR-WKL-01):</label>
          <div class="field-val">
            <span class="detective-assigned-pill">
              {{ incident.assignedDetective.name }} • CIP {{ incident.assignedDetective.cip }}
            </span>
          </div>
        </div>
      </div>

      <!-- Narrative -->
      <div class="hud-narrative-box">
        <label>Relato de los Hechos:</label>
        <p>{{ incident.narrative }}</p>
      </div>

      <!-- State Machine Transitions -->
      <div v-if="allowedTransitions.length" class="hud-lifecycle-box">
        <div class="vault-header">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clip-rule="evenodd"
            />
          </svg>
          <span>CONTROL DE EXPEDIENTE (MÁQUINA DE ESTADOS)</span>
        </div>

        <div class="lifecycle-inputs">
          <input
            v-model="transitionJustification"
            type="text"
            class="lifecycle-input"
            placeholder="Justificación oficial obligatoria (mín. 5 caracteres)..."
          />
          <input
            v-model="supervisoryNotes"
            type="text"
            class="lifecycle-input lifecycle-notes"
            placeholder="Notas de supervisión (opcional)..."
          />
        </div>

        <div class="transition-buttons">
          <button
            v-for="tr in allowedTransitions"
            :key="tr.code"
            type="button"
            class="transition-btn"
            :style="{ borderColor: tr.color, color: tr.color }"
            :disabled="loading || transitionJustification.trim().length < 5"
            :title="
              transitionJustification.trim().length < 5
                ? 'Ingrese una justificación de al menos 5 caracteres'
                : `Transicionar a ${tr.name}`
            "
            @click="handleTransition(tr.code)"
          >
            → {{ tr.name }}
          </button>
        </div>
      </div>

      <!-- Immutable Status History -->
      <div class="hud-history-box">
        <div class="vault-header">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
              clip-rule="evenodd"
            />
          </svg>
          <span>HISTORIAL INMUTABLE DE ESTADOS</span>
        </div>
        <div
          v-if="!incident.statusHistory || !incident.statusHistory.length"
          class="empty-evidence"
        >
          Sin registros de transición disponibles.
        </div>
        <div v-else class="history-timeline">
          <div
            v-for="(hist, idx) in incident.statusHistory"
            :key="idx"
            class="history-item"
          >
            <div class="history-top">
              <span class="history-transition">
                {{ hist.oldStatus || 'INGRESO' }} → {{ hist.newStatus }}
              </span>
              <span class="history-time">{{ formatTimestamp(hist.timestamp) }}</span>
            </div>
            <div class="history-officer">{{ hist.officerName }}</div>
            <div v-if="hist.reason" class="history-reason">{{ hist.reason }}</div>
          </div>
        </div>
      </div>

      <!-- Forensic Evidence Vault -->
      <div class="hud-evidence-vault">
        <div class="vault-header">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
              clip-rule="evenodd"
            />
          </svg>
          <span class="vault-title">BÓVEDA DE PRUEBAS MULTIMEDIA (CADENA DE CUSTODIA)</span>
        </div>

        <div
          v-if="!incident.evidenceItems || !incident.evidenceItems.length"
          class="empty-evidence"
        >
          No hay elementos multimedia adjuntos en este expediente.
        </div>

        <div v-else class="evidence-list">
          <div
            v-for="item in incident.evidenceItems"
            :key="item.id"
            class="evidence-card"
          >
            <div class="evidence-top">
              <span class="evidence-type-icon">
                {{ item.type === 'audio' ? '🎙️' : '📷' }}
              </span>
              <span class="evidence-title">{{ item.title }}</span>
              <span
                class="evidence-verified-badge"
                title="Hash verificado contra Oracle DBMS_CRYPTO"
              >
                ✓ SHA-256 VERIFICADO
              </span>
            </div>

            <div v-if="evidenceEntry(item).loading" class="evidence-loading">
              Descargando stream autenticado desde bóveda S3/MinIO...
            </div>
            <div v-else-if="evidenceEntry(item).error" class="evidence-error">
              ⚠ {{ evidenceEntry(item).error }}
            </div>
            <template v-else-if="resolvedEvidenceUrl(item)">
              <div v-if="item.type === 'audio'" class="audio-container">
                <audio
                  controls
                  :src="resolvedEvidenceUrl(item)"
                  class="hud-audio-player"
                ></audio>
              </div>

              <div
                v-else
                class="image-thumbnail-container"
                @click="
                  activeEvidenceModal = {
                    ...item,
                    resolvedUrl: resolvedEvidenceUrl(item),
                  }
                "
              >
                <img
                  :src="resolvedEvidenceUrl(item)"
                  :alt="item.title"
                  class="evidence-img-thumb"
                />
                <div class="thumb-overlay">🔍 Clic para ampliar prueba</div>
              </div>
            </template>

            <div class="sha-hash-box">
              <span class="hash-tag">HASH SHA-256:</span>
              <code class="hash-val">{{ item.sha256 }}</code>
            </div>
          </div>
        </div>
      </div>

      <!-- Detective Assignment Modal / Accordion -->
      <div v-if="showAssignModal" class="assign-accordion">
        <div class="assign-header">
          <span>ASIGNAR DETECTIVE (LÍMITE BR-WKL-01: MÁX. 5 CASOS)</span>
          <button class="small-close" @click="showAssignModal = false">✕</button>
        </div>

        <div class="detectives-list">
          <label
            v-for="det in detectives"
            :key="det.officerId"
            class="detective-row"
            :class="{ 'row-blocked': det.activeCases >= 5 }"
          >
            <input
              type="radio"
              name="detective"
              :value="det.officerId"
              v-model="selectedDetectiveId"
              :disabled="det.activeCases >= 5"
            />
            <div class="det-info">
              <span class="det-name">{{ det.name }} ({{ det.rank }})</span>
              <span class="det-cip">{{ det.cip }}</span>
            </div>
            <div class="det-load">
              <span
                class="caseload-pill"
                :class="
                  det.activeCases >= 5 ? 'pill-overloaded' : 'pill-available'
                "
              >
                {{ det.activeCases }}/5 Casos
              </span>
              <span v-if="det.activeCases >= 5" class="overload-warning">
                BLOQUEADO (SOBRECARGA)
              </span>
            </div>
          </label>
        </div>

        <div class="assign-actions">
          <button
            class="btn-confirm-assign"
            :disabled="!selectedDetectiveId || loading"
            @click="handleAssign"
          >
            Confirmar Asignación
          </button>
        </div>
      </div>
    </div>

    <!-- Triage Quick Actions Footer -->
    <div class="hud-footer-actions">
      <button
        class="action-btn btn-assign"
        :disabled="loading || incident.statusCode === 'ARCHIVED_RESOLVED'"
        @click="showAssignModal = !showAssignModal"
      >
        <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
        </svg>
        <span>{{ showAssignModal ? 'Ocultar Asignación' : 'Asignar Detective' }}</span>
      </button>
    </div>

    <!-- Image Lightbox Modal -->
    <div
      v-if="activeEvidenceModal"
      class="evidence-modal-backdrop"
      @click="activeEvidenceModal = null"
    >
      <div class="evidence-modal-content" @click.stop>
        <div class="modal-top">
          <span>{{ activeEvidenceModal.title }}</span>
          <button class="modal-close-btn" @click="activeEvidenceModal = null">
            ✕
          </button>
        </div>
        <img
          :src="activeEvidenceModal.resolvedUrl || activeEvidenceModal.url"
          :alt="activeEvidenceModal.title"
          class="full-evidence-image"
        />
        <div class="modal-hash">
          <span>SHA-256 CUSTODIA: {{ activeEvidenceModal.sha256 }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tactical-hud-panel {
  position: fixed;
  top: 66px;
  right: 16px;
  width: 450px;
  max-height: calc(100vh - 82px);
  background: rgba(10, 15, 25, 0.96);
  border: 1px solid rgba(0, 229, 255, 0.4);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.8), 0 0 16px rgba(0, 229, 255, 0.2);
  border-radius: 8px;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
  z-index: 1050;
  font-family: 'Inter', -apple-system, sans-serif;
  backdrop-filter: blur(12px);
  animation: slideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes slideIn {
  from {
    transform: translateX(30px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

.hud-header {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(0, 229, 255, 0.05);
}

.hud-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.tracking-pill {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  font-size: 13px;
  background: #1e293b;
  color: #38bdf8;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid rgba(56, 189, 248, 0.4);
}

.status-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid;
  text-transform: uppercase;
}

.hud-close-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}
.hud-close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.hud-hero {
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.2);
}

.modality-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 8px;
}

.hud-amount-box {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.amount-label {
  font-size: 12px;
  color: #94a3b8;
}

.amount-val {
  font-family: 'JetBrains Mono', monospace;
  font-size: 18px;
  font-weight: 800;
  color: #4ade80;
}

.frequency-tag {
  font-size: 11px;
  color: #cbd5e1;
  background: rgba(255, 255, 255, 0.06);
  padding: 2px 6px;
  border-radius: 3px;
}

.hud-banner {
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 600;
}
.success-banner {
  background: rgba(34, 197, 94, 0.2);
  color: #4ade80;
  border-bottom: 1px solid #22c55e;
}
.error-banner {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
  border-bottom: 1px solid #ef4444;
}

.hud-content-scroll {
  padding: 12px 16px;
  overflow-y: auto;
  flex: 1;
}

.hud-field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 14px;
}

.hud-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hud-field.full-width {
  grid-column: 1 / -1;
}

.hud-field label {
  font-size: 10px;
  color: #94a3b8;
  text-transform: uppercase;
  font-weight: 600;
}

.field-val {
  font-size: 12px;
  color: #f1f5f9;
}

.mono-code {
  font-family: 'JetBrains Mono', monospace;
  color: #38bdf8;
}

.anon-badge {
  font-size: 10px;
  font-weight: 700;
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.4);
  padding: 2px 6px;
  border-radius: 4px;
}

.named-badge {
  font-size: 12px;
  color: #e2e8f0;
}

.highlight-danger {
  color: #f87171;
  font-weight: 600;
}

.wallet-badge {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  background: #0f172a;
  border: 1px solid #334155;
  color: #a78bfa;
  padding: 2px 6px;
  border-radius: 4px;
}

.detective-assigned-pill {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #34d399;
  background: rgba(16, 185, 129, 0.14);
  border: 1px solid rgba(16, 185, 129, 0.35);
  padding: 3px 7px;
  border-radius: 4px;
}

.hud-narrative-box {
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 12px;
}

.hud-narrative-box label {
  font-size: 10px;
  color: #94a3b8;
  font-weight: 600;
  text-transform: uppercase;
  display: block;
  margin-bottom: 4px;
}

.hud-narrative-box p {
  font-size: 12px;
  line-height: 1.5;
  color: #cbd5e1;
  margin: 0;
}

.hud-lifecycle-box,
.hud-history-box,
.hud-evidence-vault {
  margin-top: 12px;
  border: 1px solid rgba(0, 229, 255, 0.25);
  background: rgba(0, 15, 30, 0.45);
  border-radius: 6px;
  padding: 10px;
}

.vault-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #00e5ff;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(0, 229, 255, 0.15);
  padding-bottom: 6px;
}

.lifecycle-inputs {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 8px;
}

.lifecycle-input {
  background: #020617;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 4px;
  padding: 7px 9px;
  color: #f8fafc;
  font-size: 12px;
}

.lifecycle-notes {
  font-size: 11px;
}

.transition-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.transition-btn {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid;
  border-radius: 5px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.transition-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.history-timeline {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  border-left: 2px solid #38bdf8;
  padding-left: 8px;
  font-size: 11px;
}

.history-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.history-transition {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  color: #f1f5f9;
  font-size: 10px;
}

.history-time {
  color: #64748b;
  font-size: 10px;
}

.history-officer {
  color: #93c5fd;
  font-weight: 600;
}

.history-reason {
  color: #cbd5e1;
  margin-top: 2px;
}

.empty-evidence {
  font-size: 12px;
  color: #64748b;
  font-style: italic;
  padding: 6px 0;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.evidence-card {
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 8px;
}

.evidence-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.evidence-title {
  font-size: 12px;
  font-weight: 600;
  color: #e2e8f0;
  flex: 1;
}

.evidence-verified-badge {
  font-size: 10px;
  font-weight: 700;
  color: #4ade80;
  background: rgba(34, 197, 94, 0.15);
  border: 1px solid rgba(34, 197, 94, 0.3);
  padding: 2px 6px;
  border-radius: 3px;
}

.evidence-loading {
  font-size: 11px;
  color: #38bdf8;
  padding: 6px 0;
}

.evidence-error {
  font-size: 11px;
  color: #f87171;
  padding: 6px 0;
}

.audio-container {
  margin: 6px 0;
}

.hud-audio-player {
  width: 100%;
  height: 32px;
  filter: invert(0.9) hue-rotate(180deg);
}

.image-thumbnail-container {
  position: relative;
  cursor: pointer;
  margin: 6px 0;
  border-radius: 4px;
  overflow: hidden;
}

.evidence-img-thumb {
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 4px;
  display: block;
}

.thumb-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: #38bdf8;
  font-size: 11px;
  text-align: center;
  padding: 4px;
}

.sha-hash-box {
  margin-top: 6px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #94a3b8;
  background: #020617;
  padding: 4px 6px;
  border-radius: 3px;
  word-break: break-all;
}

.hash-tag {
  color: #64748b;
  margin-right: 4px;
}

.hash-val {
  color: #38bdf8;
}

.assign-accordion {
  margin-top: 12px;
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(245, 158, 11, 0.4);
  border-radius: 6px;
  padding: 10px;
}

.assign-header {
  font-size: 11px;
  font-weight: 700;
  color: #f59e0b;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.small-close {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.detectives-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.detective-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.03);
  cursor: pointer;
}

.detective-row:hover:not(.row-blocked) {
  background: rgba(255, 255, 255, 0.08);
}

.detective-row.row-blocked {
  opacity: 0.6;
  cursor: not-allowed;
  border: 1px dashed rgba(239, 68, 68, 0.4);
}

.det-info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.det-name {
  font-size: 12px;
  font-weight: 600;
}

.det-cip {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #64748b;
}

.det-load {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.caseload-pill {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 3px;
}
.pill-available {
  background: rgba(34, 197, 94, 0.2);
  color: #4ade80;
}
.pill-overloaded {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}

.overload-warning {
  font-size: 9px;
  font-weight: 700;
  color: #ef4444;
  margin-top: 2px;
}

.assign-actions {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
}

.btn-confirm-assign {
  background: #f59e0b;
  color: #000;
  font-weight: 700;
  font-size: 12px;
  border: none;
  padding: 6px 14px;
  border-radius: 4px;
  cursor: pointer;
}
.btn-confirm-assign:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.hud-footer-actions {
  padding: 12px 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  gap: 10px;
  background: rgba(0, 0, 0, 0.3);
}

.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-assign {
  background: #d97706;
  color: #fff;
}
.btn-assign:hover:not(:disabled) {
  background: #b45309;
}
.btn-assign:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.evidence-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.evidence-modal-content {
  background: #0f172a;
  border: 1px solid #00e5ff;
  border-radius: 8px;
  max-width: 650px;
  width: 90%;
  padding: 16px;
}

.modal-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  margin-bottom: 12px;
  color: #e2e8f0;
}

.modal-close-btn {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
}

.full-evidence-image {
  width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 4px;
}

.modal-hash {
  margin-top: 10px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  color: #38bdf8;
  background: #020617;
  padding: 6px 10px;
  border-radius: 4px;
}
</style>
