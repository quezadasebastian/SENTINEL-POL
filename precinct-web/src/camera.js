import * as Cesium from 'cesium';

/**
 * Set camera to Callao / Lima Metropolitana tactical operation zone on load.
 * @returns {Function} Cancels the pending or active startup flight.
 */
export function flyToTacticalZone(viewer) {
  // Start positioned over Callao Centro / Bellavista in 2D tactical view
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(-77.1400, -12.0600, 12000),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90),
      roll: 0.0,
    },
  });

  return () => {
    if (!viewer.isDestroyed()) viewer.camera.cancelFlight();
  };
}

/** Backward compatibility alias for startup controls */
export const flyToAustin = flyToTacticalZone;
