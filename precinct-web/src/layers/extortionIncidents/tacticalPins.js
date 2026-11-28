/**
 * @module layers/extortionIncidents/tacticalPins
 * @description Generates high-visibility tactical SVG billboard pins for Cesium.
 */

import { EXTORTION_MODALITIES } from '../../services/sentinelPolService.js';

/**
 * Generate an SVG pin data URL for an extortion modality.
 */
export function createModalityPin(modalityCode) {
  const config = EXTORTION_MODALITIES[modalityCode] || {
    color: '#3B82F6',
    name: 'Denuncia',
    symbol: 'warning',
  };

  let iconSvg = '';
  switch (modalityCode) {
    case 'BUSINESS_PROTECTION_RACKET':
      // Storefront with warning
      iconSvg = `
        <rect x="11" y="16" width="18" height="14" rx="2" fill="white"/>
        <path d="M9 16 L20 8 L31 16 Z" fill="white"/>
        <rect x="16" y="22" width="8" height="8" fill="${config.color}"/>
      `;
      break;
    case 'GOTA_A_GOTA_LOAN':
      // Cash / wallet with dollar sign
      iconSvg = `
        <rect x="10" y="14" width="20" height="14" rx="3" fill="white"/>
        <circle cx="20" cy="21" r="4" fill="${config.color}"/>
        <path d="M19 18h2v6h-2z" fill="white"/>
      `;
      break;
    case 'PHONE_EXTORTION':
      // Mobile device with alert
      iconSvg = `
        <rect x="13" y="10" width="14" height="22" rx="3" fill="white"/>
        <rect x="15" y="13" width="10" height="14" fill="${config.color}"/>
        <circle cx="20" cy="29" r="1.5" fill="white"/>
      `;
      break;
    case 'EXPLOSIVE_ATTACK':
      // Detonating hazard bomb
      iconSvg = `
        <circle cx="20" cy="22" r="8" fill="#18181B" stroke="#DC2626" stroke-width="2"/>
        <path d="M20 14 L24 8 M25 7 L28 8" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
        <circle cx="28" cy="7" r="1.5" fill="#EF4444"/>
      `;
      break;
    default:
      // Default warning badge
      iconSvg = `
        <circle cx="20" cy="20" r="8" fill="white"/>
        <path d="M20 15v6M20 23v2" stroke="${config.color}" stroke-width="2.5" stroke-linecap="round"/>
      `;
      break;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 40 48">
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity="0.65"/>
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <!-- Pin base marker -->
        <path d="M20 46 C20 46 36 28 36 18 C36 9.16 28.84 2 20 2 C11.16 2 4 9.16 4 18 C4 28 20 46 20 46 Z" 
              fill="${config.color}" stroke="#FFFFFF" stroke-width="2"/>
        <!-- Inner glyph -->
        ${iconSvg}
      </g>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Generate a tactical cluster billboard showing entity count.
 */
export function createClusterPin(count) {
  const label = count > 99 ? '99+' : String(count);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
      <defs>
        <radialGradient id="clusterGlow" cx="50%" cy="50%" r="50%">
          <stop offset="60%" stop-color="#DC2626" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#7F1D1D" stop-opacity="1"/>
        </radialGradient>
        <filter id="cshadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.7"/>
        </filter>
      </defs>
      <g filter="url(#cshadow)">
        <circle cx="24" cy="24" r="21" fill="url(#clusterGlow)" stroke="#F87171" stroke-width="2.5"/>
        <circle cx="24" cy="24" r="17" fill="none" stroke="#FCA5A5" stroke-width="1" stroke-dasharray="3,2"/>
        <text x="24" y="29" font-family="'JetBrains Mono', 'Segoe UI', monospace" font-size="14" font-weight="bold" 
              fill="#FFFFFF" text-anchor="middle" dominant-baseline="central">${label}</text>
      </g>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Generate a police station shield pin.
 */
export function createPoliceStationPin(isHeadquarters = false) {
  const primaryColor = isHeadquarters ? '#1E40AF' : '#1D4ED8';
  const rimColor = isHeadquarters ? '#F59E0B' : '#60A5FA';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52">
      <defs>
        <filter id="pshadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000000" flood-opacity="0.7"/>
        </filter>
      </defs>
      <g filter="url(#pshadow)">
        <!-- Shield polygon -->
        <path d="M22 2 L40 9 C40 26 28 42 22 48 C16 42 4 26 4 9 Z" 
              fill="${primaryColor}" stroke="${rimColor}" stroke-width="2.5"/>
        <!-- Star / Badge center -->
        <polygon points="22,14 24.5,20 31,20.5 26,24.5 28,31 22,27 16,31 18,24.5 13,20.5 19.5,20" 
                 fill="${rimColor}"/>
        <text x="22" y="40" font-family="'JetBrains Mono', monospace" font-size="7.5" font-weight="bold" 
              fill="#FFFFFF" text-anchor="middle">PNP</text>
      </g>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
