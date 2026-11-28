import { createStandaloneCatalog } from './catalog.js';
import { createStandalonePlaceSearch } from './placeSearch.js';
import { CITY_POIS } from '../cityPois.js';
import { createApplication } from '../app/application.js';
import { createStandaloneScene } from './scene.js';
import { createStandaloneControls } from './controls.js';
import { createStandaloneData } from './data.js';
import { createStandaloneTools } from './tools.js';
import { resolveLocale, applyDocumentLanguage } from '../i18n/locale.js';
import {
  applyDocumentTranslations,
  getLocale,
  onLocaleChange,
  setLocale,
} from '../i18n/index.js';
import { mountApplicationViews } from '../ui/views/index.js';
import { createGoogleTokenSource } from '../maps/googleTokens.js';
import { createPoliceJurisdictionLayer } from '../layers/policeJurisdiction/index.js';
import { createExtortionIncidentsLayer } from '../layers/extortionIncidents/index.js';
import { usePrecinctAuthStore } from '../ui/stores/precinctAuth.js';

// The existing controls and layer catalog contain page-scoped state.
let constructed = false;

const OMITTED_TACTICAL_VIEWS = [
  'welcome',
  'context',
  'layer-panels',
  'provider-settings',
  'cockpit',
];

/** Compose the standalone application once per page. Reload to start again. */
export function createStandaloneApplication({
  googleApiKey,
  cesiumToken,
  geospatial = {},
  voice = {},
  sources = {},
  streetLevelProviders,
  allowQaRegistration = false,
}) {
  if (constructed)
    throw new Error('The standalone application already owns this page');
  constructed = true;
  const activeLocale = resolveLocale();
  setLocale(activeLocale);
  applyDocumentLanguage(document, activeLocale);
  // Views render the page's markup; omit non-police panels (welcome, context, OSINT layers, provider settings, cockpit).
  mountApplicationViews(document, { omit: OMITTED_TACTICAL_VIEWS });
  applyDocumentTranslations(document);
  const loadingScreen = document.getElementById('loading-screen');
  const loaderStatus = loadingScreen.querySelector('.loader-status');
  let placeSearch;
  let catalog;
  return createApplication({
    omitViews: OMITTED_TACTICAL_VIEWS,
    createScene: async (context) => {
      // A language switch applies in place; the page's own markup follows.
      context.defer(
        onLocaleChange(() => {
          applyDocumentLanguage(document, getLocale());
          applyDocumentTranslations(document);
        }),
      );
      placeSearch = createStandalonePlaceSearch({
        // The bundled city and landmark data the offline name provider reads.
        // The search package takes it as plain data rather than importing it,
        // so it stays free of application state.
        presets: CITY_POIS,
        ...geospatial,
        resolveApiKey: () => googleApiKey,
        signal: context.signal,
      });
      const scene = await createStandaloneScene({
        ...context,
        googleApiKey,
        // Without a key, Google 3D can still load with tokens from the
        // app's server when it offers them.
        googleTokens: googleApiKey ? null : createGoogleTokenSource(),
        cesiumToken,
        loaderStatus,
      });
      catalog = createStandaloneCatalog({
        sources,
        streetLevelProviders,
        nepalBoundaryResolver: (signal) =>
          scene.operations.annotationResolver.resolveRegionRingForQuery(
            'Nepal',
            signal,
            placeSearch,
            // The locator draws the border whenever it arrives.
            { budgetMs: Infinity },
          ),
        signal: context.signal,
        surface: scene.operations.surface,
      });

      // Mount Sentinel-Pol Police Tactical Layers (Jurisdiction & Extortion Incidents)
      const authStore = usePrecinctAuthStore();
      await authStore.restoreSession();

      const policeJurisdiction = createPoliceJurisdictionLayer();
      policeJurisdiction.enable(scene.viewer);
      context.defer(() => policeJurisdiction.destroy());

      const extortionIncidents = createExtortionIncidentsLayer();
      extortionIncidents.enable(scene.viewer);
      context.defer(() => extortionIncidents.destroy());

      authStore.registerViewer(scene.viewer, {
        reloadLayers: async (stationId) => {
          await Promise.all([
            policeJurisdiction.reload(stationId),
            extortionIncidents.reload(stationId),
          ]);
        },
        flyTo: (lon, lat, height) => {
          extortionIncidents.flyToCoordinates(lon, lat, height);
        },
        addOrUpdateIncident: (feature) => {
          extortionIncidents.addOrUpdateIncidentFeature(feature);
        },
      });

      return scene;
    },
    createControls: (context) =>
      createStandaloneControls({
        ...context,
        loaderStatus,
        placeSearch,
        catalog,
      }),
    createData: (context) =>
      createStandaloneData({ ...context, allowQaRegistration, catalog }),
    createTools: (context) =>
      createStandaloneTools({ ...context, loadingScreen, placeSearch, voice }),
  });
}
