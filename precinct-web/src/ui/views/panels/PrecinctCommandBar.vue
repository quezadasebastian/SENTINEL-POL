<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { usePrecinctAuthStore } from '../../stores/precinctAuth.js';
import { useIncidentHudStore } from '../../stores/incidentHud.js';
import {
  sentinelPolService,
  INVESTIGATION_STATUSES,
  EXTORTION_MODALITIES,
} from '../../../services/sentinelPolService.js';

const authStore = usePrecinctAuthStore();
const incidentHud = useIncidentHudStore();

const {
  isAuthenticated,
  isDivpolAdmin,
  user,
  activeStationScope,
  stationsList,
  incidents,
  kpiSummary,
  realtimeConnected,
  lastAlertBanner,
} = storeToRefs(authStore);

const showTriageDrawer = ref(false);
const statusFilter = ref('ALL');
const searchQuery = ref('');

const showSyndicatesModal = ref(false);
const syndicatesLoading = ref(false);
const syndicatesData = ref([]);

watch(
  isAuthenticated,
  (authed) => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('sentinel-authed', Boolean(authed));
    }
    if (!authed) {
      showTriageDrawer.value = false;
      showSyndicatesModal.value = false;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.classList.remove('sentinel-authed');
  }
});

const filteredIncidents = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return (incidents.value || []).filter((feature) => {
    const props = feature.properties || feature;
    if (statusFilter.value !== 'ALL' && props.statusCode !== statusFilter.value) {
      return false;
    }
    if (!q) return true;
    return (
      String(props.trackingCode || '').toLowerCase().includes(q) ||
      String(props.suspectAlias || '').toLowerCase().includes(q) ||
      String(props.streetAddress || '').toLowerCase().includes(q) ||
      String(props.extortionistPhone || '').toLowerCase().includes(q)
    );
  });
});

function handleScopeChange(event) {
  const val = event.target.value;
  void authStore.setStationScope(val);
}

function selectIncidentFromTriage(feature) {
  const props = feature.properties || feature;
  const coords = feature.geometry?.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    authStore.flyToLocation(coords[0], coords[1], 1800);
  }
  incidentHud.selectIncident(props);
}

function locateAlertIncident() {
  if (!lastAlertBanner.value) return;
  const coords = lastAlertBanner.value.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    authStore.flyToLocation(coords[0], coords[1], 1600);
  }
  const props = lastAlertBanner.value.feature?.properties || lastAlertBanner.value;
  incidentHud.selectIncident(props);
  authStore.dismissAlertBanner();
}

async function openSyndicatesModal() {
  showSyndicatesModal.value = true;
  syndicatesLoading.value = true;
  try {
    const res = await sentinelPolService.fetchSyndicates();
    syndicatesData.value = Array.isArray(res) ? res : res?.syndicates || [];
  } finally {
    syndicatesLoading.value = false;
  }
}

function statusInfo(code) {
  return INVESTIGATION_STATUSES[code] || { name: code, color: '#94A3B8' };
}

function modalityInfo(code) {
  return EXTORTION_MODALITIES[code] || { name: code, color: '#94A3B8' };
}
</script>

<template>
  <template v-if="isAuthenticated">
    <!-- Fixed Tactical Command Bar -->
    <header class="precinct-command-bar" aria-label="Barra de Comando Táctico PNP">
      <div class="cmd-brand">
        <svg viewBox="0 0 44 52" width="24" height="28" aria-hidden="true">
          <path
            d="M22 2 L40 9 C40 26 28 42 22 48 C16 42 4 26 4 9 Z"
            fill="#1D4ED8"
            stroke="#F59E0B"
            stroke-width="2.5"
          />
          <polygon
            points="22,14 24.5,20 31,20.5 26,24.5 28,31 22,27 16,31 18,24.5 13,20.5 19.5,20"
            fill="#F59E0B"
          />
        </svg>
        <div class="cmd-brand-text">
          <div class="cmd-title">PNP SENTINEL-POL C4</div>
          <div class="cmd-officer">
            {{ user.stationName }} • {{ user.rank }} {{ user.fullName }}
          </div>
        </div>
      </div>

      <!-- Realtime WS Badge -->
      <div
        class="ws-indicator"
        :class="realtimeConnected ? 'ws-online' : 'ws-standby'"
        :title="realtimeConnected ? 'Socket.IO conectado en tiempo real' : 'Socket.IO en espera / modo local'"
      >
        <span class="ws-dot"></span>
        <span>{{ realtimeConnected ? 'TIEMPO REAL (WS)' : 'ENLACE LOCAL (WS)' }}</span>
      </div>

      <!-- Quick KPI Counters -->
      <div class="cmd-kpis" aria-label="Indicadores rápidos">
        <div class="kpi-chip">
          <span class="kpi-label">Total</span>
          <span class="kpi-val">{{ kpiSummary.total }}</span>
        </div>
        <div class="kpi-chip kpi-blue">
          <span class="kpi-label">Sin Validar</span>
          <span class="kpi-val">{{ kpiSummary.registered }}</span>
        </div>
        <div class="kpi-chip kpi-orange">
          <span class="kpi-label">Investigación</span>
          <span class="kpi-val">{{ kpiSummary.investigation }}</span>
        </div>
        <div class="kpi-chip kpi-red">
          <span class="kpi-label">Críticos</span>
          <span class="kpi-val">{{ kpiSummary.critical }}</span>
        </div>
      </div>

      <!-- DIVPOL_ADMIN Station Scope Selector -->
      <div v-if="isDivpolAdmin" class="station-scope-wrap">
        <select
          class="station-scope-select"
          :value="activeStationScope"
          aria-label="Seleccionar Comisaría"
          @change="handleScopeChange"
        >
          <option value="all">Todas las Comisarías (DIVPOL)</option>
          <option
            v-for="st in stationsList"
            :key="st.stationId"
            :value="st.stationId"
          >
            {{ st.name }}
          </option>
        </select>
      </div>

      <!-- Actions -->
      <div class="cmd-actions">
        <button
          type="button"
          class="cmd-btn"
          :class="{ active: showTriageDrawer }"
          @click="showTriageDrawer = !showTriageDrawer"
        >
          <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V4z" />
          </svg>
          <span>Bandeja de Triaje</span>
        </button>

        <button
          type="button"
          class="cmd-btn cmd-btn-intel"
          @click="openSyndicatesModal"
        >
          <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
          <span>Redes Yape/Plin</span>
        </button>

        <button
          type="button"
          class="cmd-btn cmd-btn-logout"
          title="Cerrar Sesión"
          @click="authStore.logout()"
        >
          <svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z"
              clip-rule="evenodd"
            />
          </svg>
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </header>

    <!-- Left Triage Drawer -->
    <aside
      v-if="showTriageDrawer"
      class="triage-drawer"
      aria-label="Bandeja de Triaje de Denuncias"
    >
      <div class="drawer-header">
        <div>
          <div class="drawer-title">BANDEJA DE TRIAJE</div>
          <div class="drawer-sub">
            {{ filteredIncidents.length }} expediente(s) en vista
          </div>
        </div>
        <button
          type="button"
          class="drawer-close"
          aria-label="Cerrar Bandeja"
          @click="showTriageDrawer = false"
        >
          ✕
        </button>
      </div>

      <div class="drawer-filters">
        <input
          v-model="searchQuery"
          type="search"
          class="drawer-search"
          placeholder="Buscar código, banda, dirección..."
        />
        <select v-model="statusFilter" class="drawer-select">
          <option value="ALL">Todos los estados</option>
          <option
            v-for="(meta, code) in INVESTIGATION_STATUSES"
            :key="code"
            :value="code"
          >
            {{ meta.name }}
          </option>
        </select>
      </div>

      <div class="drawer-list">
        <div v-if="!filteredIncidents.length" class="drawer-empty">
          No hay denuncias que coincidan con el filtro aplicado.
        </div>

        <button
          v-for="feat in filteredIncidents"
          :key="feat.properties?.incidentId || feat.id"
          type="button"
          class="triage-item"
          @click="selectIncidentFromTriage(feat)"
        >
          <div class="triage-item-top">
            <span class="triage-code">{{ feat.properties?.trackingCode }}</span>
            <span
              class="triage-status"
              :style="{
                color: statusInfo(feat.properties?.statusCode).color,
                borderColor: statusInfo(feat.properties?.statusCode).color,
              }"
            >
              {{ statusInfo(feat.properties?.statusCode).name }}
            </span>
          </div>
          <div
            class="triage-modality"
            :style="{ color: modalityInfo(feat.properties?.modalityCode).color }"
          >
            {{ modalityInfo(feat.properties?.modalityCode).name }}
          </div>
          <div class="triage-meta">
            <span>{{ feat.properties?.suspectAlias || 'Sin alias' }}</span>
            <span>•</span>
            <span>{{ feat.properties?.streetAddress }}</span>
          </div>
        </button>
      </div>
    </aside>

    <!-- Syndicates Modal -->
    <div
      v-if="showSyndicatesModal"
      class="syndicate-backdrop"
      @click="showSyndicatesModal = false"
    >
      <div class="syndicate-modal" @click.stop>
        <div class="syndicate-header">
          <div>
            <div class="syndicate-kicker">INTELIGENCIA INTER-COMISARÍAS (PL/SQL)</div>
            <h2>Redes Criminales Yape / Plin Detectadas</h2>
          </div>
          <button
            type="button"
            class="drawer-close"
            @click="showSyndicatesModal = false"
          >
            ✕
          </button>
        </div>

        <div v-if="syndicatesLoading" class="syndicate-loading">
          Analizando correlaciones de billeteras digitales y teléfonos extorsivos...
        </div>
        <div v-else-if="!syndicatesData.length" class="syndicate-loading">
          No se han detectado redes operando simultáneamente en múltiples comisarías.
        </div>
        <div v-else class="syndicate-list">
          <div
            v-for="(syn, idx) in syndicatesData"
            :key="idx"
            class="syndicate-card"
          >
            <div class="syn-top">
              <span class="syn-alias">{{ syn.suspectAlias || syn.alias || 'Red No Identificada' }}</span>
              <span class="syn-badge">
                {{ syn.stationCount || syn.stations?.length || 2 }} Comisarías •
                {{ syn.incidentCount || syn.caseCount || 0 }} Casos
              </span>
            </div>
            <div class="syn-details">
              <div>
                <strong>Billetera:</strong>
                <code>{{ syn.digitalWalletTag || syn.walletTag || 'N/D' }}</code>
              </div>
              <div>
                <strong>Teléfono:</strong>
                <code>{{ syn.extortionistPhone || syn.phone || 'N/D' }}</code>
              </div>
              <div v-if="syn.totalDemandedPen != null">
                <strong>Monto acumulado:</strong>
                S/ {{ Number(syn.totalDemandedPen).toLocaleString('es-PE') }}
              </div>
            </div>
            <div v-if="syn.stations?.length" class="syn-stations">
              <span v-for="st in syn.stations" :key="st" class="syn-station-pill">
                {{ st }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Floating WebSocket Live Alert Toast -->
    <div
      v-if="lastAlertBanner"
      class="ws-alert-toast"
      role="status"
      aria-live="assertive"
    >
      <div class="alert-pulse-bar"></div>
      <div class="alert-body">
        <div class="alert-top">
          <span class="alert-tag">NUEVA DENUNCIA EN TIEMPO REAL</span>
          <button
            type="button"
            class="alert-dismiss"
            aria-label="Descartar alerta"
            @click="authStore.dismissAlertBanner()"
          >
            ✕
          </button>
        </div>
        <div class="alert-code">
          {{ lastAlertBanner.trackingCode }} —
          {{ modalityInfo(lastAlertBanner.modalityCode).name }}
        </div>
        <div class="alert-loc">
          {{ lastAlertBanner.streetAddress || lastAlertBanner.stationName }}
        </div>
        <div class="alert-actions">
          <button
            type="button"
            class="alert-locate-btn"
            @click="locateAlertIncident"
          >
            Ubicar en Mapa
          </button>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
:global(body.sentinel-authed #title-bar),
:global(body.sentinel-authed #top-center-actions),
:global(body.sentinel-authed #style-indicator) {
  top: 68px !important;
}

.precinct-command-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 54px;
  z-index: 1200;
  background: rgba(6, 11, 22, 0.94);
  border-bottom: 1px solid rgba(56, 189, 248, 0.35);
  backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px;
  color: #e2e8f0;
  font-family: 'Inter', -apple-system, sans-serif;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.65);
}

.cmd-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.cmd-brand-text {
  min-width: 0;
}

.cmd-title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 1.2px;
  color: #f8fafc;
}

.cmd-officer {
  font-size: 11px;
  color: #38bdf8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 320px;
}

.ws-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.ws-online {
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.5);
  color: #34d399;
}

.ws-standby {
  background: rgba(245, 158, 11, 0.16);
  border: 1px solid rgba(245, 158, 11, 0.5);
  color: #fbbf24;
}

.ws-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.cmd-kpis {
  display: flex;
  align-items: center;
  gap: 6px;
}

.kpi-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 5px;
  padding: 3px 8px;
  font-size: 11px;
}

.kpi-label {
  color: #94a3b8;
  font-size: 10px;
}

.kpi-val {
  font-family: 'JetBrains Mono', monospace;
  font-weight: 700;
  color: #f8fafc;
}

.kpi-blue .kpi-val { color: #60a5fa; }
.kpi-orange .kpi-val { color: #fb923c; }
.kpi-red .kpi-val { color: #f87171; }

.station-scope-select {
  background: #0f172a;
  color: #f8fafc;
  border: 1px solid rgba(245, 158, 11, 0.5);
  border-radius: 5px;
  padding: 5px 8px;
  font-size: 11px;
  font-weight: 600;
  max-width: 220px;
}

.cmd-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cmd-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(56, 189, 248, 0.35);
  color: #e2e8f0;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}

.cmd-btn:hover,
.cmd-btn.active {
  background: rgba(2, 132, 199, 0.35);
  border-color: #38bdf8;
  color: #ffffff;
}

.cmd-btn-intel {
  border-color: rgba(168, 85, 247, 0.45);
}

.cmd-btn-intel:hover {
  background: rgba(147, 51, 234, 0.3);
  border-color: #c084fc;
}

.cmd-btn-logout {
  border-color: rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.cmd-btn-logout:hover {
  background: rgba(220, 38, 38, 0.25);
  border-color: #f87171;
  color: #ffffff;
}

/* Triage Drawer */
.triage-drawer {
  position: fixed;
  top: 62px;
  left: 12px;
  bottom: 16px;
  width: 370px;
  z-index: 1150;
  background: rgba(10, 15, 28, 0.96);
  border: 1px solid rgba(56, 189, 248, 0.38);
  border-radius: 8px;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(12px);
  display: flex;
  flex-direction: column;
  color: #e2e8f0;
}

.drawer-header {
  padding: 12px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.drawer-title {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 700;
  color: #38bdf8;
}

.drawer-sub {
  font-size: 11px;
  color: #94a3b8;
}

.drawer-close {
  background: none;
  border: none;
  color: #94a3b8;
  font-size: 16px;
  cursor: pointer;
  padding: 4px 8px;
}

.drawer-filters {
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.drawer-search,
.drawer-select {
  background: #020617;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 5px;
  padding: 7px 10px;
  color: #f8fafc;
  font-size: 12px;
}

.drawer-list {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.drawer-empty {
  font-size: 12px;
  color: #64748b;
  text-align: center;
  padding: 24px 10px;
}

.triage-item {
  text-align: left;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  padding: 10px;
  color: #e2e8f0;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.triage-item:hover {
  border-color: #38bdf8;
  background: rgba(30, 41, 59, 0.95);
}

.triage-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.triage-code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 700;
  color: #38bdf8;
}

.triage-status {
  font-size: 9px;
  font-weight: 700;
  border: 1px solid;
  padding: 1px 6px;
  border-radius: 3px;
  text-transform: uppercase;
}

.triage-modality {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 3px;
}

.triage-meta {
  font-size: 11px;
  color: #94a3b8;
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

/* Syndicates Modal */
.syndicate-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2200;
  background: rgba(2, 6, 23, 0.8);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.syndicate-modal {
  width: 100%;
  max-width: 680px;
  max-height: 82vh;
  background: #0a0f1c;
  border: 1px solid rgba(192, 132, 252, 0.5);
  border-radius: 10px;
  padding: 20px;
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
}

.syndicate-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 12px;
  margin-bottom: 14px;
}

.syndicate-kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 700;
  color: #c084fc;
}

.syndicate-header h2 {
  margin: 4px 0 0;
  font-size: 17px;
}

.syndicate-loading {
  padding: 24px 0;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}

.syndicate-list {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.syndicate-card {
  background: rgba(15, 23, 42, 0.9);
  border: 1px solid rgba(192, 132, 252, 0.25);
  border-radius: 8px;
  padding: 12px;
}

.syn-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.syn-alias {
  font-weight: 700;
  font-size: 14px;
  color: #f87171;
}

.syn-badge {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  background: rgba(168, 85, 247, 0.2);
  color: #d8b4fe;
  padding: 2px 8px;
  border-radius: 4px;
}

.syn-details {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 6px;
  font-size: 12px;
  color: #cbd5e1;
}

.syn-details code {
  font-family: 'JetBrains Mono', monospace;
  color: #38bdf8;
}

.syn-stations {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.syn-station-pill {
  font-size: 10px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.25);
  padding: 2px 7px;
  border-radius: 4px;
  color: #93c5fd;
}

/* Floating WebSocket Toast */
.ws-alert-toast {
  position: fixed;
  bottom: 24px;
  right: 20px;
  width: 340px;
  z-index: 1500;
  background: rgba(15, 23, 42, 0.97);
  border: 1px solid rgba(239, 68, 68, 0.7);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.8), 0 0 20px rgba(239, 68, 68, 0.25);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  color: #f8fafc;
}

.alert-pulse-bar {
  width: 5px;
  background: #ef4444;
}

.alert-body {
  flex: 1;
  padding: 10px 12px;
}

.alert-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alert-tag {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 800;
  color: #f87171;
}

.alert-dismiss {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.alert-code {
  font-size: 12px;
  font-weight: 700;
  margin-top: 4px;
}

.alert-loc {
  font-size: 11px;
  color: #cbd5e1;
  margin-top: 2px;
}

.alert-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}

.alert-locate-btn {
  background: #dc2626;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

@media (max-width: 1150px) {
  .cmd-kpis {
    display: none;
  }
}
</style>
