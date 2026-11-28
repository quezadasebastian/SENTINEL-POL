/**
 * @module layers/policeJurisdiction
 * @description Renders police sectors (geo_sectors) and police station operational anchors in Cesium.
 */

import * as Cesium from 'cesium';
import { sentinelPolService } from '../../services/sentinelPolService.js';
import { createPoliceStationPin } from '../extortionIncidents/tacticalPins.js';
import { usePrecinctAuthStore } from '../../ui/stores/precinctAuth.js';

export function createPoliceJurisdictionLayer() {
  let viewer = null;
  let dataSource = null;
  let enabled = false;
  let currentStationId = null;

  async function loadData(stationId = currentStationId) {
    if (!viewer || !dataSource) return;
    dataSource.entities.removeAll();

    const authStore = usePrecinctAuthStore();
    if (!authStore.isAuthenticated || stationId == null) {
      viewer.scene.requestRender?.();
      return;
    }

    currentStationId = stationId;

    // 1. Load sectors (cuadrantes vecinales)
    const sectorsGeoJson =
      await sentinelPolService.fetchJurisdictionSectors(stationId);
    for (const feature of sectorsGeoJson?.features || []) {
      const coords = feature.geometry?.coordinates?.[0];
      if (!Array.isArray(coords) || !coords.length) continue;
      const hierarchy = coords.map(([lon, lat]) =>
        Cesium.Cartesian3.fromDegrees(lon, lat),
      );

      let avgLon = 0;
      let avgLat = 0;
      for (const [lon, lat] of coords) {
        avgLon += lon;
        avgLat += lat;
      }
      avgLon /= coords.length;
      avgLat /= coords.length;

      const sectorCode = feature.properties.sectorCode || 'SECTOR';
      const sectorName = feature.properties.sectorName || 'Cuadrante Policial';
      const threat = feature.properties.threatLevel;
      const fillCss =
        threat === 'CRITICAL'
          ? 'rgba(239, 68, 68, 0.14)'
          : threat === 'HIGH'
            ? 'rgba(245, 158, 11, 0.13)'
            : 'rgba(0, 180, 216, 0.12)';

      dataSource.entities.add({
        name: sectorName,
        polygon: {
          hierarchy: new Cesium.PolygonHierarchy(hierarchy),
          material: Cesium.Color.fromCssColorString(fillCss),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString('#00e5ff'),
          outlineWidth: 3,
        },
      });

      dataSource.entities.add({
        position: Cesium.Cartesian3.fromDegrees(avgLon, avgLat),
        label: {
          text: `⬡ ${sectorCode}\n${sectorName.split(' - ')[1] || sectorName}`,
          font: "11px 'JetBrains Mono', monospace",
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          fillColor: Cesium.Color.fromCssColorString('#00e5ff'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 45000),
        },
      });
    }

    // 2. Load police stations (comisarías)
    const stations = await sentinelPolService.fetchPoliceStations();
    for (const station of stations || []) {
      const [lon, lat] = station.coordinates || [];
      if (typeof lon !== 'number' || typeof lat !== 'number') continue;
      const isActiveScope =
        stationId === 'all'
          ? Boolean(station.isHeadquarters)
          : Number(station.stationId) === Number(stationId);
      const pinUrl = createPoliceStationPin(isActiveScope);

      dataSource.entities.add({
        name: station.name,
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
        billboard: {
          image: pinUrl,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          heightReference: Cesium.HeightReference.NONE,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          scale: isActiveScope ? 1.05 : 0.8,
        },
        label: {
          text: station.name,
          font: "bold 12px 'JetBrains Mono', monospace",
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          fillColor: isActiveScope
            ? Cesium.Color.fromCssColorString('#FCD34D')
            : Cesium.Color.fromCssColorString('#93C5FD'),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 4,
          verticalOrigin: Cesium.VerticalOrigin.TOP,
          pixelOffset: new Cesium.Cartesian2(0, 8),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 55000),
        },
      });
    }

    viewer.scene.requestRender?.();
  }

  return {
    id: 'police-jurisdiction',
    name: 'Demarcación y Comisarías PNP',
    get enabled() {
      return enabled;
    },

    enable(targetViewer) {
      viewer = targetViewer;
      if (!dataSource) {
        dataSource = new Cesium.CustomDataSource('police-jurisdiction-source');
      }
      if (!viewer.dataSources.contains(dataSource)) {
        viewer.dataSources.add(dataSource);
      }
      enabled = true;
      const authStore = usePrecinctAuthStore();
      if (authStore.isAuthenticated) {
        void loadData(authStore.effectiveStationId);
      }
    },

    reload(stationId) {
      if (!enabled) return Promise.resolve();
      return loadData(stationId);
    },

    disable() {
      enabled = false;
      if (viewer && dataSource) {
        dataSource.entities.removeAll();
      }
    },

    destroy() {
      this.disable();
      if (viewer && dataSource && !viewer.isDestroyed()) {
        viewer.dataSources.remove(dataSource, true);
      }
      dataSource = null;
      viewer = null;
    },
  };
}
