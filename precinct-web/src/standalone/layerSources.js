import { createDirectionsSource } from '../layers/directions/source.js';
import { createRecentImagerySource } from '../layers/recentImagery/source.js';
import { createOpenFreeMapSource } from '../sources/openFreeMap.js';
import {
  createFlightSource,
  createMilitarySource,
  createVesselSource,
} from '../sources/live/standalone.js';
import { createCctvSource } from '../layers/cctv/source.js';
import { createRadioSource } from '../layers/radio/source.js';
import { createTransitSource } from '../layers/transit/source.js';
import { createTrafficSource } from '../layers/traffic/source.js';
import { createBikeshareSource } from '../layers/bikeshare/source.js';
import { createInstallationSource } from '../layers/installations/source.js';
import { createSatelliteSource } from '../layers/satellites/source.js';
import { createLaunchSource } from '../layers/launches/source.js';
import { createAlprTileSource } from '../layers/alpr/source.js';
import { createWeatherSource } from '../layers/weather/source.js';
import { createCycloneSource } from '../layers/cyclones/source.js';
import { createWindSource } from '../layers/wind/source.js';
import { createFirmsSource } from '../layers/firms/source.js';
import { createGhostMapsSource } from '../layers/ghostMaps/source.js';
import { createMapillarySource } from '../layers/streetLevel/providers/mapillary/source.js';
import { createReferenceSources } from '../sources/reference.js';
export { createReferenceSources as createStandaloneReferenceSources } from '../sources/reference.js';

function createDormantLiveSource(label = 'Live') {
  return {
    label,
    async getSnapshot() {
      return { timestamp: Date.now(), rows: [], count: 0, status: 200 };
    },
    async getTrack() {
      return { records: [], complete: true };
    },
    async getEnrichment() {
      return null;
    },
    subscribe() {
      return () => {};
    },
    isAvailable() {
      return false;
    },
  };
}

function createDormantSatelliteSource() {
  return {
    async readGroup() {
      return '';
    },
    async loadUcs() {
      return [];
    },
    async loadSensors() {
      return [];
    },
    isAvailable() {
      return false;
    },
  };
}

function createDormantRadioSource() {
  return {
    async getDirectory() {
      return [];
    },
    async recordClick() {},
    isAvailable() {
      return false;
    },
  };
}

/** Select standalone providers without starting their acquisition. */
export function createStandaloneLayerSources(
  overrides = {},
  { createMapTiles = createOpenFreeMapSource } = {},
) {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides))
    throw new TypeError('Source overrides must be an object');
  const trafficTiles = createMapTiles({
    selectDecoded: ({ roads }) => ({ roads }),
  });
  const installationTiles = createMapTiles({
    selectDecoded: ({ military }) => ({ military }),
  });
  const defaults = {
    ...createReferenceSources(),
    directions: createDirectionsSource(),
    'recent-imagery': createRecentImagerySource(),
    // Police C4 Optimization: Silence OSINT non-police feeds (0% overhead)
    flights: createDormantLiveSource(),
    military: createDormantLiveSource(),
    vessels: createDormantLiveSource(),
    cctv: createCctvSource(),
    radio: createDormantRadioSource(),
    traffic: createTrafficSource({ mapTiles: trafficTiles }),
    transit: createTransitSource(),
    bikeshare: createBikeshareSource(),
    installations: createInstallationSource({ mapTiles: installationTiles }),
    satellites: createDormantSatelliteSource(),
    launches: createLaunchSource(),
    alpr: createAlprTileSource(),
    firms: createFirmsSource(),
    's2-ghostmaps': createGhostMapsSource(),
    wind: createWindSource(),
    weather: createWeatherSource(),
    cyclones: createCycloneSource(),
    mapillary: createMapillarySource({
      token: import.meta.env?.MAPILLARY_CLIENT_TOKEN || '',
    }),
  };
  for (const name of Object.keys(overrides)) {
    if (!Object.hasOwn(defaults, name))
      throw new TypeError(`Unknown source: ${name}`);
  }
  return { ...defaults, ...overrides };
}
