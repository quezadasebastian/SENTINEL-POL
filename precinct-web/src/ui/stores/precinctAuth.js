import { markRaw } from 'vue';
import { defineStore } from 'pinia';
import { sentinelPolService } from '../../services/sentinelPolService.js';
import { useIncidentHudStore } from './incidentHud.js';

const TOKEN_STORAGE_KEY = 'sentinel_pol_token';
const USER_STORAGE_KEY = 'sentinel_pol_user';

function readStoredToken() {
  try {
    return globalThis.sessionStorage?.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function readStoredUser() {
  try {
    const raw = globalThis.sessionStorage?.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSession(token, user) {
  try {
    if (token && user) {
      globalThis.sessionStorage?.setItem(TOKEN_STORAGE_KEY, token);
      globalThis.sessionStorage?.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      globalThis.sessionStorage?.removeItem(TOKEN_STORAGE_KEY);
      globalThis.sessionStorage?.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted modes
  }
}

export const usePrecinctAuthStore = defineStore('precinctAuth', {
  state: () => {
    const storedToken = readStoredToken();
    const storedUser = readStoredUser();
    if (storedToken) {
      sentinelPolService.setToken(storedToken);
    }
    return {
      token: storedToken,
      user: storedUser,
      activeStationScope:
        storedUser?.appRole === 'DIVPOL_ADMIN'
          ? storedUser.stationId || 'all'
          : storedUser?.stationId ?? null,
      stationsList: [],
      incidents: [],
      viewerRef: null,
      viewerCallbacks: {
        reloadLayers: null,
        flyTo: null,
        addOrUpdateIncident: null,
      },
      realtimeConnected: false,
      lastAlertBanner: null,
      authLoading: false,
      authError: null,
    };
  },

  getters: {
    isAuthenticated: (state) => Boolean(state.token && state.user),
    isDivpolAdmin: (state) => state.user?.appRole === 'DIVPOL_ADMIN',
    effectiveStationId: (state) => {
      if (state.user?.appRole === 'DIVPOL_ADMIN') {
        return state.activeStationScope ?? 'all';
      }
      return state.user?.stationId ?? state.activeStationScope ?? null;
    },
    kpiSummary: (state) => {
      const list = state.incidents || [];
      let registered = 0;
      let investigation = 0;
      let critical = 0;
      for (const f of list) {
        const p = f.properties || f;
        if (p.statusCode === 'REGISTERED') registered += 1;
        if (
          p.statusCode === 'UNDER_INVESTIGATION' ||
          p.statusCode === 'INTERVENTION_SCHEDULED'
        ) {
          investigation += 1;
        }
        if (
          p.modalityCode === 'EXPLOSIVE_ATTACK' ||
          p.modalityCode === 'PHYSICAL_HARASSMENT' ||
          p.statusCode === 'INTERVENTION_SCHEDULED'
        ) {
          critical += 1;
        }
      }
      return {
        total: list.length,
        registered,
        investigation,
        critical,
      };
    },
  },

  actions: {
    async login(username, password) {
      this.authLoading = true;
      this.authError = null;
      try {
        const result = await sentinelPolService.login(username, password);
        this.token = result.accessToken;
        this.user = result.user;
        this.activeStationScope =
          result.user?.appRole === 'DIVPOL_ADMIN'
            ? result.user.stationId || 'all'
            : result.user.stationId;
        persistSession(this.token, this.user);

        const hudStore = useIncidentHudStore();
        hudStore.setStationId(this.effectiveStationId);

        this.stationsList = await sentinelPolService.fetchPoliceStations();
        this.startRealtime();
        await this._syncViewerWithScope();
        return result.user;
      } catch (err) {
        this.authError =
          err?.message || 'Error al autenticar dependencia policial.';
        throw err;
      } finally {
        this.authLoading = false;
      }
    },

    async restoreSession() {
      const storedToken = readStoredToken();
      if (!storedToken) return false;
      sentinelPolService.setToken(storedToken);
      try {
        const res = await sentinelPolService.fetchMe();
        this.token = storedToken;
        this.user = res.user;
        this.activeStationScope =
          res.user?.appRole === 'DIVPOL_ADMIN'
            ? this.activeStationScope || res.user.stationId || 'all'
            : res.user.stationId;
        persistSession(this.token, this.user);

        const hudStore = useIncidentHudStore();
        hudStore.setStationId(this.effectiveStationId);

        this.stationsList = await sentinelPolService.fetchPoliceStations();
        this.startRealtime();
        await this._syncViewerWithScope();
        return true;
      } catch {
        this.logout();
        return false;
      }
    },

    logout() {
      sentinelPolService.disconnectRealtime();
      sentinelPolService.setToken(null);
      this.token = null;
      this.user = null;
      this.activeStationScope = null;
      this.incidents = [];
      this.realtimeConnected = false;
      this.lastAlertBanner = null;
      this.authError = null;
      persistSession(null, null);

      const hudStore = useIncidentHudStore();
      hudStore.clearSelection();

      void this.viewerCallbacks.reloadLayers?.(null);
    },

    async setStationScope(stationId) {
      if (!this.isAuthenticated) return;
      if (!this.isDivpolAdmin && Number(stationId) !== Number(this.user.stationId)) {
        return;
      }
      this.activeStationScope = stationId === 'all' ? 'all' : Number(stationId);
      const hudStore = useIncidentHudStore();
      hudStore.setStationId(this.effectiveStationId);
      hudStore.clearSelection();
      await this._syncViewerWithScope();
    },

    registerViewer(viewer, callbacks = {}) {
      this.viewerRef = viewer ? markRaw(viewer) : null;
      this.viewerCallbacks = {
        reloadLayers: callbacks.reloadLayers || null,
        flyTo: callbacks.flyTo || null,
        addOrUpdateIncident: callbacks.addOrUpdateIncident || null,
      };
      if (this.isAuthenticated) {
        void this._syncViewerWithScope();
      }
    },

    async _syncViewerWithScope() {
      if (!this.isAuthenticated) return;
      const scope = this.effectiveStationId;
      if (this.viewerCallbacks.reloadLayers) {
        await this.viewerCallbacks.reloadLayers(scope);
      }
      this._flyToScope(scope);
    },

    _flyToScope(scope) {
      if (scope === 'all') {
        this.flyToLocation(-77.08, -12.06, 26000);
        return;
      }
      const station = this.stationsList.find(
        (s) => Number(s.stationId) === Number(scope),
      );
      const coords = station?.coordinates || this.user?.hqCoordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        this.flyToLocation(coords[0], coords[1], 4500);
      }
    },

    flyToLocation(lon, lat, height = 2200) {
      if (
        typeof lon !== 'number' ||
        typeof lat !== 'number' ||
        Number.isNaN(lon) ||
        Number.isNaN(lat)
      ) {
        return;
      }
      this.viewerCallbacks.flyTo?.(lon, lat, height);
    },

    setIncidentsList(features) {
      this.incidents = Array.isArray(features) ? [...features] : [];
    },

    upsertIncidentFeature(feature) {
      if (!feature?.properties) return;
      const id = Number(feature.properties.incidentId);
      const idx = this.incidents.findIndex(
        (f) => Number(f.properties?.incidentId) === id,
      );
      if (idx >= 0) {
        const next = [...this.incidents];
        next[idx] = feature;
        this.incidents = next;
      } else {
        this.incidents = [feature, ...this.incidents];
      }

      const hudStore = useIncidentHudStore();
      if (
        hudStore.selectedIncident &&
        Number(hudStore.selectedIncident.incidentId) === id
      ) {
        hudStore.selectedIncident = { ...feature.properties };
      }
    },

    startRealtime() {
      if (!this.token) return;
      sentinelPolService.connectRealtime(this.token, {
        onConnect: () => {
          this.realtimeConnected = true;
        },
        onDisconnect: () => {
          this.realtimeConnected = false;
        },
        onError: () => {
          this.realtimeConnected = false;
        },
        onIncidentCreated: (feature) => {
          if (!feature?.properties) return;
          const scope = this.effectiveStationId;
          const incStation = Number(feature.properties.stationId);
          if (scope !== 'all' && Number(scope) !== incStation) return;

          this.upsertIncidentFeature(feature);
          this.viewerCallbacks.addOrUpdateIncident?.(feature);
          this.lastAlertBanner = {
            ...feature.properties,
            coordinates: feature.geometry?.coordinates || null,
            feature,
            receivedAt: Date.now(),
          };
        },
        onIncidentUpdated: (payload) => {
          const feature = payload?.feature;
          if (feature?.properties) {
            const scope = this.effectiveStationId;
            const incStation = Number(feature.properties.stationId);
            if (scope !== 'all' && Number(scope) !== incStation) return;
            this.upsertIncidentFeature(feature);
            this.viewerCallbacks.addOrUpdateIncident?.(feature);
          } else if (payload?.incidentId && payload?.statusCode) {
            const idx = this.incidents.findIndex(
              (f) =>
                Number(f.properties?.incidentId) === Number(payload.incidentId),
            );
            if (idx >= 0) {
              const updated = {
                ...this.incidents[idx],
                properties: {
                  ...this.incidents[idx].properties,
                  statusCode: payload.statusCode,
                },
              };
              this.upsertIncidentFeature(updated);
              this.viewerCallbacks.addOrUpdateIncident?.(updated);
            }
          }
        },
      });
    },

    dismissAlertBanner() {
      this.lastAlertBanner = null;
    },
  },
});
