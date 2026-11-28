/**
 * @module layers/extortionIncidents
 * @description Real-time Extortion Incident Feed with tactical modality markers and EntityClustering in Cesium.
 */

import * as Cesium from 'cesium';
import { sentinelPolService } from '../../services/sentinelPolService.js';
import { createModalityPin, createClusterPin } from './tacticalPins.js';
import { useIncidentHudStore } from '../../ui/stores/incidentHud.js';
import { usePrecinctAuthStore } from '../../ui/stores/precinctAuth.js';

export function createExtortionIncidentsLayer() {
  let viewer = null;
  let dataSource = null;
  let clickHandler = null;
  let enabled = false;
  let currentStationId = null;

  function setupClustering(ds) {
    ds.clustering.enabled = true;
    ds.clustering.pixelRange = 40;
    ds.clustering.minimumClusterSize = 3;
    ds.clustering.clusterBillboards = true;
    ds.clustering.clusterLabels = false;
    ds.clustering.clusterPoints = false;

    ds.clustering.clusterEvent.addEventListener((clusteredEntities, cluster) => {
      cluster.label.show = false;
      cluster.billboard.show = true;
      cluster.billboard.image = createClusterPin(clusteredEntities.length);
      cluster.billboard.verticalOrigin = Cesium.VerticalOrigin.CENTER;
      cluster.billboard.disableDepthTestDistance = Number.POSITIVE_INFINITY;
    });
  }

  function setupClickHandler() {
    if (!viewer || clickHandler) return;
    clickHandler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

    clickHandler.setInputAction((click) => {
      const pickedObject = viewer.scene.pick(click.position);
      if (Cesium.defined(pickedObject) && pickedObject.id) {
        const entity = pickedObject.id;
        const incidentData = entity.properties?.incidentData?.getValue?.();
        if (incidentData) {
          const store = useIncidentHudStore();
          store.selectIncident(incidentData);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  function upsertEntityFromFeature(feature) {
    if (!dataSource || !feature?.geometry?.coordinates || !feature?.properties) {
      return;
    }
    const [lon, lat] = feature.geometry.coordinates;
    const props = feature.properties;
    const entityId = `incident-${props.incidentId}`;
    const existing = dataSource.entities.getById(entityId);
    if (existing) {
      dataSource.entities.remove(existing);
    }

    const pinUrl = createModalityPin(props.modalityCode);

    dataSource.entities.add({
      id: entityId,
      name: `${props.trackingCode} - ${props.modalityCode}`,
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      billboard: {
        image: pinUrl,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scale: 0.9,
      },
      label: {
        text: props.trackingCode,
        font: "bold 10px 'JetBrains Mono', monospace",
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        fillColor: Cesium.Color.fromCssColorString('#FFFFFF'),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        verticalOrigin: Cesium.VerticalOrigin.TOP,
        pixelOffset: new Cesium.Cartesian2(0, 4),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 25000),
      },
      properties: new Cesium.PropertyBag({
        incidentData: props,
      }),
    });
  }

  async function loadData(stationId = currentStationId) {
    if (!viewer || !dataSource) return;
    dataSource.entities.removeAll();

    const authStore = usePrecinctAuthStore();
    if (!authStore.isAuthenticated || stationId == null) {
      authStore.setIncidentsList([]);
      viewer.scene.requestRender?.();
      return;
    }

    currentStationId = stationId;
    const incidentsGeoJson =
      await sentinelPolService.fetchExtortionIncidents(stationId);
    const features = incidentsGeoJson?.features || [];

    for (const feature of features) {
      upsertEntityFromFeature(feature);
    }

    authStore.setIncidentsList(features);
    viewer.scene.requestRender?.();
  }

  function addOrUpdateIncidentFeature(feature) {
    if (!viewer || !dataSource || !enabled) return;
    upsertEntityFromFeature(feature);
    viewer.scene.requestRender?.();
  }

  function flyToCoordinates(lon, lat, height = 2200) {
    if (!viewer || viewer.isDestroyed()) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, height),
      duration: 1.2,
    });
  }

  return {
    id: 'extortion-incidents',
    name: 'Denuncias de Extorsión (Tiempo Real)',
    get enabled() {
      return enabled;
    },

    enable(targetViewer) {
      viewer = targetViewer;
      if (!dataSource) {
        dataSource = new Cesium.CustomDataSource('extortion-incidents-source');
        setupClustering(dataSource);
      }
      if (!viewer.dataSources.contains(dataSource)) {
        viewer.dataSources.add(dataSource);
      }
      setupClickHandler();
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

    addOrUpdateIncidentFeature,
    flyToCoordinates,

    disable() {
      enabled = false;
      if (viewer && dataSource) {
        dataSource.entities.removeAll();
      }
      if (clickHandler) {
        clickHandler.destroy();
        clickHandler = null;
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

    refresh(stationId) {
      if (enabled) return loadData(stationId);
      return Promise.resolve();
    },
  };
}
