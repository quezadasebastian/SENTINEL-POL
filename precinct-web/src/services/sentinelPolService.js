/**
 * @module services/sentinelPolService
 * @description Police GIS and Extortion Incident Integration Adapter for Sentinel-Pol.
 * Connects with NestJS + Oracle 23ai backend (/api/v1 & /socket.io) or provides resilient offline fallback data.
 */

import { io } from 'socket.io-client';

// Official investigation statuses from BACKEND_CONTRACTS.md
export const INVESTIGATION_STATUSES = Object.freeze({
  REGISTERED: {
    id: 1,
    code: 'REGISTERED',
    name: 'Ingresado al Sistema',
    color: '#3B82F6',
    badgeClass: 'badge-registered',
  },
  PRECINCT_VALIDATED: {
    id: 2,
    code: 'PRECINCT_VALIDATED',
    name: 'Validado por Oficial de Guardia',
    color: '#EAB308',
    badgeClass: 'badge-validated',
  },
  UNDER_INVESTIGATION: {
    id: 3,
    code: 'UNDER_INVESTIGATION',
    name: 'En Investigación Activa',
    color: '#F97316',
    badgeClass: 'badge-investigation',
  },
  INTERVENTION_SCHEDULED: {
    id: 4,
    code: 'INTERVENTION_SCHEDULED',
    name: 'Operativo Programado',
    color: '#EF4444',
    badgeClass: 'badge-scheduled',
  },
  REFERRED_TO_PROSECUTOR: {
    id: 5,
    code: 'REFERRED_TO_PROSECUTOR',
    name: 'Derivado a Fiscalía',
    color: '#8B5CF6',
    badgeClass: 'badge-prosecutor',
  },
  ARCHIVED_RESOLVED: {
    id: 6,
    code: 'ARCHIVED_RESOLVED',
    name: 'Concluido / Archivado',
    color: '#10B981',
    badgeClass: 'badge-archived',
  },
});

// Valid state machine transitions (BACKEND_CONTRACTS.md)
export const VALID_STATUS_TRANSITIONS = Object.freeze({
  REGISTERED: ['PRECINCT_VALIDATED', 'ARCHIVED_RESOLVED'],
  PRECINCT_VALIDATED: ['UNDER_INVESTIGATION', 'ARCHIVED_RESOLVED'],
  UNDER_INVESTIGATION: [
    'INTERVENTION_SCHEDULED',
    'REFERRED_TO_PROSECUTOR',
    'ARCHIVED_RESOLVED',
  ],
  INTERVENTION_SCHEDULED: ['REFERRED_TO_PROSECUTOR', 'ARCHIVED_RESOLVED'],
  REFERRED_TO_PROSECUTOR: ['ARCHIVED_RESOLVED'],
  ARCHIVED_RESOLVED: [],
});

// Official extortion modalities from BACKEND_CONTRACTS.md
export const EXTORTION_MODALITIES = Object.freeze({
  BUSINESS_PROTECTION_RACKET: {
    code: 'BUSINESS_PROTECTION_RACKET',
    name: 'Cobro de Cupos a Negocios / Obras',
    color: '#EF4444',
    symbol: 'store',
    markerClass: 'marker-racket',
  },
  GOTA_A_GOTA_LOAN: {
    code: 'GOTA_A_GOTA_LOAN',
    name: 'Préstamos Usureros "Gota a Gota"',
    color: '#A855F7',
    symbol: 'payments',
    markerClass: 'marker-gota',
  },
  PHONE_EXTORTION: {
    code: 'PHONE_EXTORTION',
    name: 'Extorsión Telefónica / WhatsApp',
    color: '#F59E0B',
    symbol: 'phone_iphone',
    markerClass: 'marker-phone',
  },
  EXPLOSIVE_ATTACK: {
    code: 'EXPLOSIVE_ATTACK',
    name: 'Atentados con Explosivos / Dinamita',
    color: '#DC2626',
    symbol: 'dangerous',
    markerClass: 'marker-explosive',
  },
  TRANSIT_HUB_FEE: {
    code: 'TRANSIT_HUB_FEE',
    name: 'Cobro de Cupos en Paraderos / Transporte',
    color: '#06B6D4',
    symbol: 'directions_bus',
    markerClass: 'marker-transit',
  },
  PHYSICAL_HARASSMENT: {
    code: 'PHYSICAL_HARASSMENT',
    name: 'Amedrentamiento y Disparos a Fachadas',
    color: '#EA580C',
    symbol: 'emergency',
    markerClass: 'marker-harassment',
  },
});

// Seed Police Stations (6 Comisarías Lima & Callao)
export const SEED_POLICE_STATIONS = [
  {
    stationId: 1,
    code: 'STA-LIMA-01',
    name: 'Comisaría PNP Alfonso Ugarte',
    district: 'Cercado de Lima',
    address: 'Av. Alfonso Ugarte 1352, Lima',
    phone: '(01) 330-2101',
    coordinates: [-77.0422, -12.0497],
    unitId: 1,
    unitName: 'DIVPOL CENTRO 1',
    isHeadquarters: false,
  },
  {
    stationId: 2,
    code: 'STA-LIMA-02',
    name: 'Comisaría PNP Cotabambas',
    district: 'Cercado de Lima',
    address: 'Jr. Cotabambas 258, Lima',
    phone: '(01) 428-3344',
    coordinates: [-77.0338, -12.0558],
    unitId: 1,
    unitName: 'DIVPOL CENTRO 1',
    isHeadquarters: false,
  },
  {
    stationId: 3,
    code: 'STA-SUR-01',
    name: 'Comisaría PNP Miraflores',
    district: 'Miraflores',
    address: 'Calle Porta 250, Miraflores',
    phone: '(01) 445-6111',
    coordinates: [-77.0295, -12.119],
    unitId: 2,
    unitName: 'DIVPOL SUR 1',
    isHeadquarters: false,
  },
  {
    stationId: 4,
    code: 'STA-SUR-02',
    name: 'Comisaría PNP Barranco',
    district: 'Barranco',
    address: 'Av. Grau 350, Barranco',
    phone: '(01) 247-0190',
    coordinates: [-77.0205, -12.1435],
    unitId: 2,
    unitName: 'DIVPOL SUR 1',
    isHeadquarters: false,
  },
  {
    stationId: 5,
    code: 'STA-CALLAO-01',
    name: 'Comisaría PNP Alipio Ponce (Callao)',
    district: 'Callao',
    address: 'Jr. Dos de Mayo 450, Callao',
    phone: '(01) 429-0123',
    coordinates: [-77.1425, -12.0575],
    unitId: 3,
    unitName: 'DIVPOL CALLAO',
    isHeadquarters: true,
  },
  {
    stationId: 6,
    code: 'STA-NORTE-01',
    name: 'Comisaría PNP San Martín de Porres',
    district: 'San Martín de Porres',
    address: 'Av. Perú 2140, San Martín de Porres',
    phone: '(01) 567-8899',
    coordinates: [-77.0685, -12.0125],
    unitId: 4,
    unitName: 'DIVPOL NORTE 3',
    isHeadquarters: false,
  },
];

// Offline demo credentials fallback (used only if backend API is unreachable)
const OFFLINE_DEMO_ACCOUNTS = [
  {
    username: 'comisaria.callao',
    password: 'Sentinel2026!',
    user: {
      officerId: 10,
      cip: '31556677',
      username: 'comisaria.callao',
      fullName: 'Rosa Guerrero Medina',
      rank: 'Mayor PNP',
      appRole: 'STATION_COMMANDER',
      stationId: 5,
      stationCode: 'STA-CALLAO-01',
      stationName: 'Comisaría PNP Alipio Ponce (Callao)',
      hqCoordinates: [-77.1425, -12.0575],
      unitId: 3,
      unitName: 'DIVPOL CALLAO',
    },
  },
  {
    username: 'comisaria.alfonso',
    password: 'Sentinel2026!',
    user: {
      officerId: 1,
      cip: '30112233',
      username: 'comisaria.alfonso',
      fullName: 'Carlos Mendoza Quispe',
      rank: 'Comandante PNP',
      appRole: 'STATION_COMMANDER',
      stationId: 1,
      stationCode: 'STA-LIMA-01',
      stationName: 'Comisaría PNP Alfonso Ugarte',
      hqCoordinates: [-77.0422, -12.0497],
      unitId: 1,
      unitName: 'DIVPOL CENTRO 1',
    },
  },
  {
    username: 'comisaria.miraflores',
    password: 'Sentinel2026!',
    user: {
      officerId: 6,
      cip: '30998877',
      username: 'comisaria.miraflores',
      fullName: 'Elena Vargas Salcedo',
      rank: 'Mayor PNP',
      appRole: 'STATION_COMMANDER',
      stationId: 3,
      stationCode: 'STA-SUR-01',
      stationName: 'Comisaría PNP Miraflores',
      hqCoordinates: [-77.0295, -12.119],
      unitId: 2,
      unitName: 'DIVPOL SUR 1',
    },
  },
  {
    username: 'comisaria.smp',
    password: 'Sentinel2026!',
    user: {
      officerId: 14,
      cip: '31778899',
      username: 'comisaria.smp',
      fullName: 'Jorge Paredes Huamán',
      rank: 'Mayor PNP',
      appRole: 'STATION_COMMANDER',
      stationId: 6,
      stationCode: 'STA-NORTE-01',
      stationName: 'Comisaría PNP San Martín de Porres',
      hqCoordinates: [-77.0685, -12.0125],
      unitId: 4,
      unitName: 'DIVPOL NORTE 3',
    },
  },
  {
    username: 'admin.divpol',
    password: 'Admin2026!',
    user: {
      officerId: 99,
      cip: '30000001',
      username: 'admin.divpol',
      fullName: 'Gral. PNP Luis Alberto Flores',
      rank: 'General PNP',
      appRole: 'DIVPOL_ADMIN',
      stationId: 'all',
      stationCode: 'DIVPOL-REG',
      stationName: 'Comando Regional DIVPOL Lima/Callao',
      hqCoordinates: [-77.0428, -12.0464],
      unitId: 0,
      unitName: 'REGPOL LIMA-CALLAO',
    },
  },
];

// Seed Jurisdictional Sectors (WGS84 GeoJSON Polygons)
export const SEED_GEO_SECTORS = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 1,
      properties: {
        sectorId: 1,
        sectorCode: 'SEC-LIMA-01',
        sectorName: 'Sector Alfonso Ugarte - Plaza Dos de Mayo',
        stationId: 1,
        stationName: 'Comisaría PNP Alfonso Ugarte',
        patrolUnits: 4,
        threatLevel: 'HIGH',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.052, -12.058],
            [-77.036, -12.058],
            [-77.036, -12.042],
            [-77.052, -12.042],
            [-77.052, -12.058],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 2,
      properties: {
        sectorId: 2,
        sectorCode: 'SEC-LIMA-02',
        sectorName: 'Sector Cotabambas - Mesa Redonda / Grau',
        stationId: 2,
        stationName: 'Comisaría PNP Cotabambas',
        patrolUnits: 5,
        threatLevel: 'CRITICAL',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.036, -12.064],
            [-77.022, -12.064],
            [-77.022, -12.048],
            [-77.036, -12.048],
            [-77.036, -12.064],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 3,
      properties: {
        sectorId: 3,
        sectorCode: 'SEC-SUR-01',
        sectorName: 'Sector Miraflores - Óvalo / Larcomar',
        stationId: 3,
        stationName: 'Comisaría PNP Miraflores',
        patrolUnits: 4,
        threatLevel: 'MEDIUM',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.042, -12.132],
            [-77.018, -12.132],
            [-77.018, -12.108],
            [-77.042, -12.108],
            [-77.042, -12.132],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 4,
      properties: {
        sectorId: 4,
        sectorCode: 'SEC-SUR-02',
        sectorName: 'Sector Barranco - Boulevard / Estadio',
        stationId: 4,
        stationName: 'Comisaría PNP Barranco',
        patrolUnits: 3,
        threatLevel: 'MEDIUM',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.03, -12.156],
            [-77.01, -12.156],
            [-77.01, -12.133],
            [-77.03, -12.133],
            [-77.03, -12.156],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 5,
      properties: {
        sectorId: 5,
        sectorCode: 'SEC-CALLAO-01',
        sectorName: 'Sector Callao Cercado - Sáenz Peña / Puerto',
        stationId: 5,
        stationName: 'Comisaría PNP Alipio Ponce (Callao)',
        patrolUnits: 5,
        threatLevel: 'CRITICAL',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.158, -12.067],
            [-77.128, -12.067],
            [-77.128, -12.047],
            [-77.158, -12.047],
            [-77.158, -12.067],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      id: 6,
      properties: {
        sectorId: 6,
        sectorCode: 'SEC-NORTE-01',
        sectorName: 'Sector SMP - Av. Perú / Habich',
        stationId: 6,
        stationName: 'Comisaría PNP San Martín de Porres',
        patrolUnits: 4,
        threatLevel: 'HIGH',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-77.084, -12.025],
            [-77.054, -12.025],
            [-77.054, -11.998],
            [-77.084, -11.998],
            [-77.084, -12.025],
          ],
        ],
      },
    },
  ],
};

// Seed Extortion Incidents (offline fallback aligned with BACKEND_CONTRACTS.md)
export const SEED_EXTORTION_INCIDENTS = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      id: 1,
      geometry: {
        type: 'Point',
        coordinates: [-77.1432, -12.0578],
      },
      properties: {
        incidentId: 1,
        trackingCode: 'INC-2026-000001',
        modalityCode: 'BUSINESS_PROTECTION_RACKET',
        statusCode: 'UNDER_INVESTIGATION',
        demandedAmount: 2500.0,
        currency: 'PEN',
        paymentFrequency: 'MONTHLY',
        suspectAlias: 'Los Injertos del Puerto',
        extortionistPhone: '+51 987 123 456',
        digitalWalletTag: '987123456 (Yape)',
        isAnonymous: 'Y',
        complainantName: '[IDENTIDAD PROTEGIDA POR FISCALÍA]',
        streetAddress: 'Jr. Miller 342, Callao',
        stationId: 5,
        stationName: 'Comisaría PNP Alipio Ponce (Callao)',
        sectorId: 5,
        sectorCode: 'SEC-CALLAO-01',
        incidentTimestamp: '2026-11-28T09:30:00Z',
        narrative:
          'Sujetos armados en motocicleta lineal dejaron sobre manila cerrado con 2 casquillos calibre 9mm y nota exigiendo cupo mensual de S/ 2,500 para dejar operar bodega y distribuidora de abarrotes.',
        assignedDetective: {
          officerId: 11,
          name: 'Marco Rivas Calderón',
          cip: '31556688',
        },
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'REGISTERED',
            officerName: 'Sistema Ingesta Móvil',
            reason: 'Registro ciudadano inicial georreferenciado.',
            timestamp: '2026-11-28T09:30:00Z',
          },
          {
            oldStatus: 'REGISTERED',
            newStatus: 'PRECINCT_VALIDATED',
            officerName: 'Mayor PNP Rosa Guerrero Medina',
            reason: 'Validado en mesa de guardia con evidencia fotográfica.',
            timestamp: '2026-11-28T09:42:00Z',
          },
          {
            oldStatus: 'PRECINCT_VALIDATED',
            newStatus: 'UNDER_INVESTIGATION',
            officerName: 'Mayor PNP Rosa Guerrero Medina',
            reason: 'Asignado a Cap. Marco Rivas para diligencias preliminares.',
            timestamp: '2026-11-28T10:05:00Z',
          },
        ],
        evidenceItems: [
          {
            id: 'EVD-001',
            type: 'audio',
            typeCode: 'AUDIO_RECORDING',
            title: 'Audio extorsivo WhatsApp (1m 12s)',
            url: 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg',
            sha256:
              '4a3b7c89f012de34bc567890ef1234567890abcdef1234567890abcdef123456',
            verified: true,
          },
        ],
      },
    },
    {
      type: 'Feature',
      id: 2,
      geometry: {
        type: 'Point',
        coordinates: [-77.1365, -12.0605],
      },
      properties: {
        incidentId: 2,
        trackingCode: 'INC-2026-000002',
        modalityCode: 'GOTA_A_GOTA_LOAN',
        statusCode: 'REGISTERED',
        demandedAmount: 350.0,
        currency: 'PEN',
        paymentFrequency: 'DAILY',
        suspectAlias: "Cobrador 'El Chamo' - Red Gota a Gota",
        extortionistPhone: '+51 922 881 992',
        digitalWalletTag: '922881992 (Plin)',
        isAnonymous: 'N',
        complainantName: 'Víctor Raúl Mendoza Huamán',
        streetAddress: 'Av. Sáenz Peña 1120, Callao',
        stationId: 5,
        stationName: 'Comisaría PNP Alipio Ponce (Callao)',
        sectorId: 5,
        sectorCode: 'SEC-CALLAO-01',
        incidentTimestamp: '2026-11-28T10:15:00Z',
        narrative:
          'Préstamo inicial de S/ 1,000 cobrado con interés diario abusivo. Tres motorizados amedrentaron el puesto de mercado exigiendo depósito inmediato por Plin.',
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'REGISTERED',
            officerName: 'Sistema Ingesta Móvil',
            reason: 'Ingreso inicial por aplicativo ciudadano.',
            timestamp: '2026-11-28T10:15:00Z',
          },
        ],
        evidenceItems: [],
      },
    },
    {
      type: 'Feature',
      id: 3,
      geometry: {
        type: 'Point',
        coordinates: [-77.0435, -12.0492],
      },
      properties: {
        incidentId: 3,
        trackingCode: 'INC-2026-000003',
        modalityCode: 'EXPLOSIVE_ATTACK',
        statusCode: 'PRECINCT_VALIDATED',
        demandedAmount: 50000.0,
        currency: 'PEN',
        paymentFrequency: 'ONE_TIME',
        suspectAlias: 'Los Injertos del Puerto',
        extortionistPhone: '+51 987 123 456',
        digitalWalletTag: '987123456 (Yape)',
        isAnonymous: 'Y',
        complainantName: '[EMPRESA CONSTRUCTORA - IDENTIDAD PROTEGIDA]',
        streetAddress: 'Av. Alfonso Ugarte 840, Cercado de Lima',
        stationId: 1,
        stationName: 'Comisaría PNP Alfonso Ugarte',
        sectorId: 1,
        sectorCode: 'SEC-LIMA-01',
        incidentTimestamp: '2026-11-28T04:20:00Z',
        narrative:
          'Detonación de artefacto explosivo en obra de edificación multifamiliar exigiendo cupo de S/ 50,000.',
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'REGISTERED',
            officerName: 'Sistema Ingesta',
            reason: 'Alerta temprana UDEX.',
            timestamp: '2026-11-28T04:20:00Z',
          },
          {
            oldStatus: 'REGISTERED',
            newStatus: 'PRECINCT_VALIDATED',
            officerName: 'Cmdte. PNP Carlos Mendoza Quispe',
            reason: 'Acta policial y peritaje preliminar verificados.',
            timestamp: '2026-11-28T05:10:00Z',
          },
        ],
        evidenceItems: [],
      },
    },
    {
      type: 'Feature',
      id: 4,
      geometry: {
        type: 'Point',
        coordinates: [-77.0308, -12.1185],
      },
      properties: {
        incidentId: 4,
        trackingCode: 'INC-2026-000004',
        modalityCode: 'PHONE_EXTORTION',
        statusCode: 'REGISTERED',
        demandedAmount: 1500.0,
        currency: 'USD',
        paymentFrequency: 'ONE_TIME',
        suspectAlias: 'Falsa Facción Norte',
        extortionistPhone: '+51 945 009 118',
        digitalWalletTag: '945009118 (Yape)',
        isAnonymous: 'N',
        complainantName: 'Dra. Gladys Paredes Ríos',
        streetAddress: 'Av. José Pardo 610, Miraflores',
        stationId: 3,
        stationName: 'Comisaría PNP Miraflores',
        sectorId: 3,
        sectorCode: 'SEC-SUR-01',
        incidentTimestamp: '2026-11-28T11:45:00Z',
        narrative:
          'Llamadas extorsivas a clínica dental con videos intimidatorios exigiendo $ 1,500 en plazo de 24 horas.',
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'REGISTERED',
            officerName: 'Sistema Ingesta Móvil',
            reason: 'Denuncia móvil verificada por geolocalización.',
            timestamp: '2026-11-28T11:45:00Z',
          },
        ],
        evidenceItems: [],
      },
    },
    {
      type: 'Feature',
      id: 5,
      geometry: {
        type: 'Point',
        coordinates: [-77.0672, -12.0138],
      },
      properties: {
        incidentId: 5,
        trackingCode: 'INC-2026-000005',
        modalityCode: 'TRANSIT_HUB_FEE',
        statusCode: 'INTERVENTION_SCHEDULED',
        demandedAmount: 800.0,
        currency: 'PEN',
        paymentFrequency: 'WEEKLY',
        suspectAlias: 'Los Gatilleros de Lima Norte',
        extortionistPhone: '+51 991 442 331',
        digitalWalletTag: '991442331 (Plin)',
        isAnonymous: 'Y',
        complainantName: '[IDENTIDAD PROTEGIDA POR FISCALÍA]',
        streetAddress: 'Av. Perú cuadra 22, San Martín de Porres',
        stationId: 6,
        stationName: 'Comisaría PNP San Martín de Porres',
        sectorId: 6,
        sectorCode: 'SEC-NORTE-01',
        incidentTimestamp: '2026-11-28T08:15:00Z',
        narrative:
          'Cobro de cupos semanal a paradero informal de mototaxis y combis con disparos al aire.',
        statusHistory: [
          {
            oldStatus: null,
            newStatus: 'REGISTERED',
            officerName: 'Sistema Ingesta',
            reason: 'Registro anónimo ciudadano.',
            timestamp: '2026-11-28T08:15:00Z',
          },
          {
            oldStatus: 'REGISTERED',
            newStatus: 'PRECINCT_VALIDATED',
            officerName: 'Mayor PNP Jorge Paredes Huamán',
            reason: 'Validado en comisaría.',
            timestamp: '2026-11-28T08:40:00Z',
          },
          {
            oldStatus: 'PRECINCT_VALIDATED',
            newStatus: 'UNDER_INVESTIGATION',
            officerName: 'Mayor PNP Jorge Paredes Huamán',
            reason: 'Pesquisas de inteligencia.',
            timestamp: '2026-11-28T09:00:00Z',
          },
          {
            oldStatus: 'UNDER_INVESTIGATION',
            newStatus: 'INTERVENTION_SCHEDULED',
            officerName: 'Mayor PNP Jorge Paredes Huamán',
            reason: 'Operativo conjunto programado con SUAT.',
            timestamp: '2026-11-28T11:00:00Z',
          },
        ],
        evidenceItems: [],
      },
    },
  ],
};

// Seed Detectives Caseload (Enforces BR-WKL-01: max 5 active cases)
export const SEED_DETECTIVES = [
  {
    officerId: 11,
    cip: '31556688',
    name: 'Marco Rivas Calderón',
    rank: 'Capitán PNP',
    specialty: 'INVESTIGATION',
    stationId: 5,
    activeCases: 3,
    maxAllowedCases: 5,
    assignmentStatus: 'AVAILABLE',
  },
  {
    officerId: 12,
    cip: '31948512',
    name: 'Carla Soto Mendoza',
    rank: 'Teniente PNP',
    specialty: 'INVESTIGATION',
    stationId: 5,
    activeCases: 5,
    maxAllowedCases: 5,
    assignmentStatus: 'BLOCKED_OVERLOADED',
  },
  {
    officerId: 2,
    cip: '30819201',
    name: 'Jorge Luis Valdivia',
    rank: 'Alférez PNP',
    specialty: 'INVESTIGATION',
    stationId: 1,
    activeCases: 1,
    maxAllowedCases: 5,
    assignmentStatus: 'AVAILABLE',
  },
  {
    officerId: 7,
    cip: '33019482',
    name: 'Rosa Huamán Prado',
    rank: 'SO. Superior PNP',
    specialty: 'INVESTIGATION',
    stationId: 3,
    activeCases: 2,
    maxAllowedCases: 5,
    assignmentStatus: 'AVAILABLE',
  },
  {
    officerId: 15,
    cip: '32850193',
    name: 'Pedro Castillo Reyes',
    rank: 'Teniente PNP',
    specialty: 'INVESTIGATION',
    stationId: 6,
    activeCases: 4,
    maxAllowedCases: 5,
    assignmentStatus: 'AVAILABLE',
  },
];

const SEED_SYNDICATES = [
  {
    suspectAlias: 'Los Injertos del Puerto',
    digitalWalletTag: '987123456 (Yape)',
    extortionistPhone: '+51 987 123 456',
    incidentCount: 3,
    stationCount: 2,
    stations: ['Comisaría PNP Alipio Ponce (Callao)', 'Comisaría PNP Alfonso Ugarte'],
    modalities: ['BUSINESS_PROTECTION_RACKET', 'EXPLOSIVE_ATTACK'],
    totalDemandedPen: 52500,
  },
  {
    suspectAlias: 'Red Gota a Gota Norte-Callao',
    digitalWalletTag: '922881992 (Plin)',
    extortionistPhone: '+51 922 881 992',
    incidentCount: 2,
    stationCount: 2,
    stations: ['Comisaría PNP Alipio Ponce (Callao)', 'Comisaría PNP San Martín de Porres'],
    modalities: ['GOTA_A_GOTA_LOAN', 'PHONE_EXTORTION'],
    totalDemandedPen: 1150,
  },
];

function isOfflineToken(token) {
  return typeof token === 'string' && token.startsWith('offline-demo-');
}

/**
 * SentinelPolService class
 */
export class SentinelPolService {
  constructor(baseUrl = import.meta.env?.VITE_BACKEND_API_URL || '/api/v1') {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this._token = null;
    this._socket = null;
    this._incidentsCache = JSON.parse(JSON.stringify(SEED_EXTORTION_INCIDENTS));
  }

  setToken(token) {
    this._token = token || null;
  }

  getToken() {
    if (this._token) return this._token;
    try {
      return globalThis.sessionStorage?.getItem('sentinel_pol_token') || null;
    } catch {
      return null;
    }
  }

  getAuthHeaders(extra = {}) {
    const token = this.getToken();
    return {
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async _extractError(response, fallbackMsg) {
    try {
      const payload = await response.json();
      return (
        payload?.message ||
        payload?.error ||
        (Array.isArray(payload?.errors) ? payload.errors.join(', ') : null) ||
        fallbackMsg
      );
    } catch {
      return fallbackMsg;
    }
  }

  async login(username, password) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser || !cleanPass) {
      throw new Error('Ingrese usuario de dependencia y contraseña.');
    }

    try {
      const response = await fetch(`${this.baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
      });

      if (response.ok) {
        const data = await response.json();
        this.setToken(data.accessToken);
        return data;
      }

      // Real auth failure from running backend -> propagate without offline bypass
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        const msg = await this._extractError(
          response,
          'Credenciales policiales inválidas.',
        );
        throw new Error(msg);
      }

      // 404 / 502 / 503 / 504 -> backend unavailable, evaluate offline demo fallback
    } catch (err) {
      // Re-throw explicit auth errors
      if (
        err instanceof Error &&
        !/Failed to fetch|NetworkError|fetch/i.test(err.message)
      ) {
        throw err;
      }
    }

    const demoMatch = OFFLINE_DEMO_ACCOUNTS.find(
      (acc) => acc.username === cleanUser && acc.password === cleanPass,
    );
    if (!demoMatch) {
      throw new Error(
        'Backend no disponible y las credenciales no coinciden con el modo demostración offline.',
      );
    }

    const offlineToken = `offline-demo-${demoMatch.username}`;
    this.setToken(offlineToken);
    return {
      accessToken: offlineToken,
      user: { ...demoMatch.user },
      offline: true,
    };
  }

  async fetchMe() {
    const token = this.getToken();
    if (!token) throw new Error('Sin sesión activa');

    if (isOfflineToken(token)) {
      const username = token.replace('offline-demo-', '');
      const match = OFFLINE_DEMO_ACCOUNTS.find((a) => a.username === username);
      if (match) return { user: { ...match.user }, offline: true };
      throw new Error('Sesión offline inválida');
    }

    const response = await fetch(`${this.baseUrl}/auth/me`, {
      headers: this.getAuthHeaders(),
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error('Sesión expirada o no autorizada.');
    }
    if (!response.ok) {
      throw new Error(
        await this._extractError(response, 'Error al validar sesión actual.'),
      );
    }
    const data = await response.json();
    return data?.user ? data : { user: data };
  }

  async fetchPoliceStations() {
    const token = this.getToken();
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(`${this.baseUrl}/stations`, {
          headers: this.getAuthHeaders(),
        });
        if (response.ok) return await response.json();
      } catch {
        // Fallback to seed
      }
    }
    return SEED_POLICE_STATIONS;
  }

  async fetchJurisdictionSectors(stationId = 'all') {
    const token = this.getToken();
    const scope = stationId ?? 'all';
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(
          `${this.baseUrl}/stations/${encodeURIComponent(scope)}/sectors`,
          { headers: this.getAuthHeaders() },
        );
        if (response.ok) return await response.json();
      } catch {
        // Resilient fallback to seed
      }
    }
    if (scope === 'all') return SEED_GEO_SECTORS;
    return {
      type: 'FeatureCollection',
      features: SEED_GEO_SECTORS.features.filter(
        (f) => Number(f.properties.stationId) === Number(scope),
      ),
    };
  }

  async fetchExtortionIncidents(stationId = 'all') {
    const token = this.getToken();
    const scope = stationId ?? 'all';
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(
          `${this.baseUrl}/stations/${encodeURIComponent(scope)}/incidents`,
          { headers: this.getAuthHeaders() },
        );
        if (response.ok) {
          const data = await response.json();
          this._incidentsCache = data;
          return data;
        }
      } catch {
        // Resilient fallback
      }
    }
    if (scope === 'all') return this._incidentsCache;
    return {
      type: 'FeatureCollection',
      features: this._incidentsCache.features.filter(
        (f) => Number(f.properties.stationId) === Number(scope),
      ),
    };
  }

  async fetchDetectives(stationId = 'all') {
    const token = this.getToken();
    const scope = stationId ?? 'all';
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(
          `${this.baseUrl}/stations/${encodeURIComponent(scope)}/detectives`,
          { headers: this.getAuthHeaders() },
        );
        if (response.ok) return await response.json();
      } catch {
        // Resilient fallback
      }
    }
    if (scope === 'all') return SEED_DETECTIVES;
    const filtered = SEED_DETECTIVES.filter(
      (d) => Number(d.stationId) === Number(scope),
    );
    return filtered.length ? filtered : SEED_DETECTIVES;
  }

  async transitionStatus(
    incidentId,
    newStatusCode,
    officerId,
    justification,
    supervisoryNotes = '',
  ) {
    const token = this.getToken();
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(
          `${this.baseUrl}/incidents/${encodeURIComponent(incidentId)}/status`,
          {
            method: 'POST',
            headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              new_status_code: newStatusCode,
              officer_id: officerId,
              justification,
              ...(supervisoryNotes ? { supervisory_notes: supervisoryNotes } : {}),
            }),
          },
        );
        if (response.ok) return await response.json();
        if (response.status >= 400 && response.status < 500) {
          throw new Error(
            await this._extractError(
              response,
              `Error ${response.status} al cambiar estado del expediente.`,
            ),
          );
        }
      } catch (err) {
        if (
          err instanceof Error &&
          !/Failed to fetch|NetworkError|fetch/i.test(err.message)
        ) {
          throw err;
        }
      }
    }

    // Offline local in-memory update
    const feature = this._incidentsCache.features.find(
      (f) => Number(f.properties.incidentId) === Number(incidentId),
    );
    if (feature) {
      const oldStatus = feature.properties.statusCode;
      feature.properties.statusCode = newStatusCode;
      feature.properties.statusHistory = [
        ...(feature.properties.statusHistory || []),
        {
          oldStatus,
          newStatus: newStatusCode,
          officerName: 'Oficial en Turno (Demo)',
          reason: justification,
          timestamp: new Date().toISOString(),
        },
      ];
    }
    return { success: true, incidentId, newStatusCode, feature };
  }

  async assignDetective(incidentId, officerId, roleCode = 'LEAD_INVESTIGATOR') {
    const token = this.getToken();
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(
          `${this.baseUrl}/incidents/${encodeURIComponent(incidentId)}/assignments`,
          {
            method: 'POST',
            headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              officer_id: officerId,
              role_code: roleCode,
            }),
          },
        );
        if (response.ok) return await response.json();
        if (response.status >= 400 && response.status < 500) {
          throw new Error(
            await this._extractError(
              response,
              `Error ${response.status} al asignar detective.`,
            ),
          );
        }
      } catch (err) {
        if (
          err instanceof Error &&
          !/Failed to fetch|NetworkError|fetch/i.test(err.message)
        ) {
          throw err;
        }
      }
    }

    const detective = SEED_DETECTIVES.find(
      (d) => Number(d.officerId) === Number(officerId),
    );
    if (detective && detective.activeCases >= 5) {
      throw new Error(
        'ORA-20032: El oficial seleccionado ha alcanzado el límite máximo de 5 casos activos (Regla BR-WKL-01).',
      );
    }

    if (detective) {
      detective.activeCases += 1;
      if (detective.activeCases >= 5) {
        detective.assignmentStatus = 'BLOCKED_OVERLOADED';
      }
    }
    const feature = this._incidentsCache.features.find(
      (f) => Number(f.properties.incidentId) === Number(incidentId),
    );
    if (feature && detective) {
      feature.properties.assignedDetective = {
        officerId: detective.officerId,
        name: detective.name,
        cip: detective.cip,
      };
      if (
        feature.properties.statusCode === 'REGISTERED' ||
        feature.properties.statusCode === 'PRECINCT_VALIDATED'
      ) {
        feature.properties.statusCode = 'UNDER_INVESTIGATION';
      }
    }
    return {
      success: true,
      incidentId,
      officerId,
      assignedDetective: detective
        ? {
            officerId: detective.officerId,
            name: detective.name,
            cip: detective.cip,
          }
        : null,
    };
  }

  async fetchSyndicates() {
    const token = this.getToken();
    if (!isOfflineToken(token)) {
      try {
        const response = await fetch(`${this.baseUrl}/analytics/syndicates`, {
          headers: this.getAuthHeaders(),
        });
        if (response.ok) return await response.json();
      } catch {
        // Fallback
      }
    }
    return SEED_SYNDICATES;
  }

  async fetchSummary(stationId = 'all') {
    const token = this.getToken();
    if (!isOfflineToken(token)) {
      try {
        const query =
          stationId && stationId !== 'all'
            ? `?stationId=${encodeURIComponent(stationId)}`
            : '';
        const response = await fetch(`${this.baseUrl}/analytics/summary${query}`, {
          headers: this.getAuthHeaders(),
        });
        if (response.ok) return await response.json();
      } catch {
        // Fallback
      }
    }
    const features =
      stationId === 'all'
        ? this._incidentsCache.features
        : this._incidentsCache.features.filter(
            (f) => Number(f.properties.stationId) === Number(stationId),
          );
    const byStatus = {};
    let totalAmountPen = 0;
    for (const f of features) {
      const s = f.properties.statusCode;
      byStatus[s] = (byStatus[s] || 0) + 1;
      if (f.properties.currency === 'PEN') {
        totalAmountPen += Number(f.properties.demandedAmount || 0);
      }
    }
    return { total: features.length, byStatus, totalAmountPen };
  }

  /**
   * Fetch protected evidence stream with Bearer JWT and return a blob: object URL.
   * For external fallback URLs (offline seed), returns the URL directly.
   */
  async fetchEvidenceBlobUrl(evidenceUrl) {
    if (!evidenceUrl) return null;
    if (/^https?:\/\//i.test(evidenceUrl)) {
      try {
        const parsed = new URL(evidenceUrl);
        if (parsed.origin !== globalThis.location?.origin) {
          return { url: evidenceUrl, isObjectUrl: false };
        }
      } catch {
        return { url: evidenceUrl, isObjectUrl: false };
      }
    }

    const response = await fetch(evidenceUrl, {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      throw new Error(
        `No se pudo descargar evidencia (${response.status}).`,
      );
    }
    const blob = await response.blob();
    return { url: URL.createObjectURL(blob), isObjectUrl: true };
  }

  /**
   * Establish authenticated Socket.IO connection for live incident updates.
   */
  connectRealtime(token, handlers = {}) {
    this.disconnectRealtime();
    if (!token || isOfflineToken(token)) {
      return null;
    }

    let targetOrigin;
    try {
      if (/^https?:\/\//i.test(this.baseUrl)) {
        targetOrigin = new URL(this.baseUrl).origin;
      }
    } catch {
      targetOrigin = undefined;
    }

    const socket = io(targetOrigin, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => handlers.onConnect?.());
    socket.on('disconnect', (reason) => handlers.onDisconnect?.(reason));
    socket.on('connect_error', (err) => handlers.onError?.(err));
    socket.on('incident:created', (feature) => handlers.onIncidentCreated?.(feature));
    socket.on('incident:updated', (payload) => handlers.onIncidentUpdated?.(payload));

    this._socket = socket;
    return socket;
  }

  disconnectRealtime() {
    if (this._socket) {
      this._socket.removeAllListeners();
      this._socket.disconnect();
      this._socket = null;
    }
  }
}

export const sentinelPolService = new SentinelPolService();
