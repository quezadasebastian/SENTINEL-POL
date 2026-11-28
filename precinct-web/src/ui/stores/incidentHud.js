import { defineStore } from 'pinia';
import {
  sentinelPolService,
  INVESTIGATION_STATUSES,
  EXTORTION_MODALITIES,
  VALID_STATUS_TRANSITIONS,
} from '../../services/sentinelPolService.js';
import { usePrecinctAuthStore } from './precinctAuth.js';

export const useIncidentHudStore = defineStore('incidentHud', {
  state: () => ({
    selectedIncident: null,
    stationId: 5,
    activeTab: 'details',
    detectives: [],
    loading: false,
    actionError: null,
    actionSuccess: null,
  }),

  getters: {
    hasSelection: (state) => Boolean(state.selectedIncident),
    statusMeta: (state) => {
      if (!state.selectedIncident) return null;
      const code = state.selectedIncident.statusCode;
      return (
        INVESTIGATION_STATUSES[code] || {
          name: code,
          color: '#6B7280',
          badgeClass: 'badge-default',
        }
      );
    },
    modalityMeta: (state) => {
      if (!state.selectedIncident) return null;
      const code = state.selectedIncident.modalityCode;
      return (
        EXTORTION_MODALITIES[code] || {
          name: code,
          color: '#6B7280',
          symbol: 'warning',
        }
      );
    },
    allowedTransitions: (state) => {
      if (!state.selectedIncident) return [];
      const current = state.selectedIncident.statusCode;
      const codes = VALID_STATUS_TRANSITIONS[current] || [];
      return codes.map((code) => ({
        code,
        ...(INVESTIGATION_STATUSES[code] || { name: code, color: '#94A3B8' }),
      }));
    },
    formattedAmount: (state) => {
      if (!state.selectedIncident) return '';
      const { demandedAmount, currency } = state.selectedIncident;
      const amount = Number(demandedAmount || 0);
      const symbol = currency === 'PEN' ? 'S/' : currency === 'USD' ? '$' : '€';
      return `${symbol} ${amount.toLocaleString('es-PE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
  },

  actions: {
    setStationId(stationId) {
      this.stationId = stationId || 5;
    },

    selectIncident(incident) {
      this.selectedIncident = incident ? { ...incident } : null;
      this.activeTab = 'details';
      this.actionError = null;
      this.actionSuccess = null;
      if (incident) {
        const targetStation = incident.stationId || this.stationId;
        void this.fetchDetectives(targetStation);
      }
    },

    clearSelection() {
      this.selectedIncident = null;
      this.actionError = null;
      this.actionSuccess = null;
    },

    async fetchDetectives(overrideStationId) {
      const targetStation =
        overrideStationId ||
        this.selectedIncident?.stationId ||
        this.stationId ||
        'all';
      this.detectives = await sentinelPolService.fetchDetectives(targetStation);
    },

    async transitionStatus(
      newStatusCode,
      justification,
      supervisoryNotes = '',
    ) {
      if (!this.selectedIncident) return;
      const reason = String(justification || '').trim();
      if (reason.length < 5) {
        this.actionError =
          'La justificación operativa debe tener al menos 5 caracteres.';
        return;
      }

      this.loading = true;
      this.actionError = null;
      this.actionSuccess = null;

      try {
        const authStore = usePrecinctAuthStore();
        const officerId = authStore.user?.officerId || 10;
        const result = await sentinelPolService.transitionStatus(
          this.selectedIncident.incidentId,
          newStatusCode,
          officerId,
          reason,
          supervisoryNotes,
        );

        const oldStatus = this.selectedIncident.statusCode;
        if (result?.feature?.properties) {
          this.selectedIncident = { ...result.feature.properties };
        } else {
          this.selectedIncident.statusCode = newStatusCode;
          const officerLabel = authStore.user
            ? `${authStore.user.rank} ${authStore.user.fullName}`
            : 'Oficial de Guardia';
          this.selectedIncident.statusHistory = [
            ...(this.selectedIncident.statusHistory || []),
            {
              oldStatus,
              newStatus: newStatusCode,
              officerName: officerLabel,
              reason,
              timestamp: new Date().toISOString(),
            },
          ];
        }

        const updatedFeature = {
          type: 'Feature',
          id: this.selectedIncident.incidentId,
          geometry: result?.feature?.geometry || null,
          properties: { ...this.selectedIncident },
        };
        authStore.upsertIncidentFeature(updatedFeature);
        authStore.viewerCallbacks?.addOrUpdateIncident?.(updatedFeature);

        const targetMeta = INVESTIGATION_STATUSES[newStatusCode];
        this.actionSuccess = `Estado actualizado a: ${targetMeta?.name || newStatusCode}`;
        return result;
      } catch (err) {
        this.actionError = err.message || 'Error al transicionar estado.';
        throw err;
      } finally {
        this.loading = false;
      }
    },

    async validateIncident(
      justification = 'Validado en mesa de guardia conforme a ley.',
    ) {
      return this.transitionStatus('PRECINCT_VALIDATED', justification);
    },

    async assignDetective(officerId, roleCode = 'LEAD_INVESTIGATOR') {
      if (!this.selectedIncident) return;
      this.loading = true;
      this.actionError = null;
      this.actionSuccess = null;
      try {
        const result = await sentinelPolService.assignDetective(
          this.selectedIncident.incidentId,
          officerId,
          roleCode,
        );
        const matched = this.detectives.find(
          (d) => Number(d.officerId) === Number(officerId),
        );
        if (result?.assignedDetective || matched) {
          this.selectedIncident.assignedDetective = result?.assignedDetective || {
            officerId: matched.officerId,
            name: matched.name,
            cip: matched.cip,
          };
        }
        if (
          this.selectedIncident.statusCode === 'REGISTERED' ||
          this.selectedIncident.statusCode === 'PRECINCT_VALIDATED'
        ) {
          this.selectedIncident.statusCode = 'UNDER_INVESTIGATION';
        }
        const authStore = usePrecinctAuthStore();
        const updatedFeature = {
          type: 'Feature',
          id: this.selectedIncident.incidentId,
          properties: { ...this.selectedIncident },
        };
        authStore.upsertIncidentFeature(updatedFeature);
        authStore.viewerCallbacks?.addOrUpdateIncident?.(updatedFeature);

        this.actionSuccess =
          'Detective asignado exitosamente (Regla BR-WKL-01 cumplida).';
        await this.fetchDetectives(this.selectedIncident.stationId);
        return result;
      } catch (err) {
        this.actionError = err.message || 'Error al asignar detective';
        throw err;
      } finally {
        this.loading = false;
      }
    },
  },
});
