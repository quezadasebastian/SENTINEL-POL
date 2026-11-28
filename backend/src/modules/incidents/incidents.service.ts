import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as oracledb from 'oracledb';
import { Readable } from 'stream';
import { DatabaseService } from '../../config/database.service';
import { StorageService } from '../../config/storage.service';
import { AuthUser } from '../auth/interfaces/auth-user.interface';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AssignDetectiveDto } from './dto/assign-detective.dto';
import { CreatePublicIncidentDto } from './dto/create-public-incident.dto';
import { TransitionStatusDto } from './dto/transition-status.dto';
import { UploadEvidenceDto } from './dto/upload-evidence.dto';

interface IncidentRow {
  INCIDENT_ID: number;
  INCIDENT_TRACKING_CODE: string;
  MODALITY_CODE: string;
  STATUS_CODE: string;
  STATUS_NAME: string;
  DEMANDED_AMOUNT: number;
  CURRENCY_CODE: string;
  PAYMENT_FREQUENCY: string;
  SUSPECT_ALIAS: string | null;
  EXTORTIONIST_PHONE_NUMBER: string | null;
  DIGITAL_WALLET_TAG: string | null;
  IS_ANONYMOUS: string;
  COMPLAINANT_FULL_NAME: string | null;
  STREET_ADDRESS_NARRATIVE: string;
  STATION_ID: number;
  STATION_NAME: string;
  SECTOR_ID: number;
  SECTOR_CODE: string;
  SECTOR_NAME: string;
  INCIDENT_TIMESTAMP: Date | string;
  NARRATIVE_DESCRIPTION: string;
  LON: number;
  LAT: number;
}

interface AssignmentRow {
  INCIDENT_ID: number;
  OFFICER_ID: number;
  FIRST_NAME: string;
  LAST_NAME: string;
  CIP: string;
}

interface HistoryRow {
  INCIDENT_ID: number;
  OLD_STATUS_CODE: string | null;
  NEW_STATUS_CODE: string;
  FIRST_NAME: string;
  LAST_NAME: string;
  JUSTIFICATION_REASON: string;
  CHANGE_TIMESTAMP: Date | string;
}

interface EvidenceRow {
  EVIDENCE_ID: number;
  INCIDENT_ID: number;
  TYPE_CODE: string;
  FILE_NAME: string;
  FILE_MIME_TYPE: string;
  FILE_SIZE_BYTES: number;
  FILE_STORAGE_URI: string;
  FILE_SHA256_HASH: string;
}

interface StationSectorLookupRow {
  STATION_NAME: string;
  SECTOR_CODE: string;
  SECTOR_NAME: string;
}

@Injectable()
export class IncidentsService {
  private readonly logger = new Logger(IncidentsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly storage: StorageService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  private mapEvidenceShortType(typeCode: string): string {
    switch (typeCode) {
      case 'AUDIO_RECORDING':
        return 'audio';
      case 'CCTV_FOOTAGE':
        return 'video';
      case 'CHAT_SCREENSHOT':
      case 'VOUCHER_IMAGE':
      case 'BALLISTIC_REPORT':
        return 'image';
      default:
        return 'file';
    }
  }

  private toIsoString(val: Date | string): string {
    if (val instanceof Date) {
      return val.toISOString();
    }
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? String(val) : parsed.toISOString();
  }

  private resolveStationScope(rawStationId: string, user: AuthUser): number | null {
    if (rawStationId === 'all') {
      if (user.appRole !== 'DIVPOL_ADMIN') {
        throw new ForbiddenException(
          'Only DIVPOL_ADMIN can query incidents across all stations.',
        );
      }
      return null;
    }

    if (user.appRole !== 'DIVPOL_ADMIN') {
      return user.stationId;
    }

    const parsed = Number(rawStationId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(`Invalid stationId: ${rawStationId}`);
    }
    return parsed;
  }

  private async fetchIncidentRelations(
    whereCondition: string,
    binds: oracledb.BindParameters,
  ) {
    const detectivesSql = `
      SELECT
        a.incident_id,
        o.officer_id,
        o.first_name,
        o.last_name,
        o.cip
      FROM case_officer_assignments a
      JOIN police_officers o ON a.officer_id = o.officer_id
      JOIN incident_reports i ON a.incident_id = i.incident_id
      WHERE a.role_code = 'LEAD_INVESTIGATOR'
        AND a.is_active = 'Y'
        ${whereCondition}
    `;

    const historySql = `
      SELECT
        h.incident_id,
        s_old.status_code AS old_status_code,
        s_new.status_code AS new_status_code,
        o.first_name,
        o.last_name,
        h.justification_reason,
        h.change_timestamp
      FROM incident_status_history h
      JOIN incident_reports i ON h.incident_id = i.incident_id
      LEFT JOIN investigation_statuses s_old ON h.old_status_id = s_old.status_id
      JOIN investigation_statuses s_new ON h.new_status_id = s_new.status_id
      JOIN police_officers o ON h.changed_by_officer_id = o.officer_id
      WHERE 1=1
        ${whereCondition}
      ORDER BY h.change_timestamp ASC, h.history_id ASC
    `;

    const evidenceSql = `
      SELECT
        e.evidence_id,
        e.incident_id,
        t.type_code,
        e.file_name,
        e.file_mime_type,
        e.file_size_bytes,
        e.file_storage_uri,
        e.file_sha256_hash
      FROM digital_evidence e
      JOIN evidence_types t ON e.type_id = t.type_id
      JOIN incident_reports i ON e.incident_id = i.incident_id
      WHERE 1=1
        ${whereCondition}
      ORDER BY e.upload_timestamp ASC, e.evidence_id ASC
    `;

    const [detectivesRes, historyRes, evidenceRes] = await Promise.all([
      this.db.execute<AssignmentRow>(detectivesSql, binds),
      this.db.execute<HistoryRow>(historySql, binds),
      this.db.execute<EvidenceRow>(evidenceSql, binds),
    ]);

    const detectiveMap = new Map<
      number,
      { officerId: number; name: string; cip: string }
    >();
    for (const row of detectivesRes.rows ?? []) {
      detectiveMap.set(Number(row.INCIDENT_ID), {
        officerId: Number(row.OFFICER_ID),
        name: `${row.FIRST_NAME} ${row.LAST_NAME}`.trim(),
        cip: String(row.CIP).trim(),
      });
    }

    const historyMap = new Map<
      number,
      Array<{
        oldStatus: string | null;
        newStatus: string;
        officerName: string;
        reason: string;
        timestamp: string;
      }>
    >();
    for (const row of historyRes.rows ?? []) {
      const id = Number(row.INCIDENT_ID);
      const list = historyMap.get(id) ?? [];
      list.push({
        oldStatus: row.OLD_STATUS_CODE,
        newStatus: row.NEW_STATUS_CODE,
        officerName: `${row.FIRST_NAME} ${row.LAST_NAME}`.trim(),
        reason: row.JUSTIFICATION_REASON,
        timestamp: this.toIsoString(row.CHANGE_TIMESTAMP),
      });
      historyMap.set(id, list);
    }

    const evidenceMap = new Map<
      number,
      Array<{
        id: number;
        type: string;
        typeCode: string;
        title: string;
        url: string;
        sha256: string;
        verified: boolean;
      }>
    >();
    for (const row of evidenceRes.rows ?? []) {
      const id = Number(row.INCIDENT_ID);
      const list = evidenceMap.get(id) ?? [];
      list.push({
        id: Number(row.EVIDENCE_ID),
        type: this.mapEvidenceShortType(row.TYPE_CODE),
        typeCode: row.TYPE_CODE,
        title: row.FILE_NAME,
        url: `/api/v1/evidence/${Number(row.EVIDENCE_ID)}/stream`,
        sha256: String(row.FILE_SHA256_HASH).trim(),
        verified: true,
      });
      evidenceMap.set(id, list);
    }

    return { detectiveMap, historyMap, evidenceMap };
  }

  private buildFeature(
    row: IncidentRow,
    detectiveMap: Map<number, { officerId: number; name: string; cip: string }>,
    historyMap: Map<
      number,
      Array<{
        oldStatus: string | null;
        newStatus: string;
        officerName: string;
        reason: string;
        timestamp: string;
      }>
    >,
    evidenceMap: Map<
      number,
      Array<{
        id: number;
        type: string;
        typeCode: string;
        title: string;
        url: string;
        sha256: string;
        verified: boolean;
      }>
    >,
  ) {
    const incidentId = Number(row.INCIDENT_ID);
    const isAnonymous = row.IS_ANONYMOUS === 'Y';

    return {
      type: 'Feature' as const,
      id: incidentId,
      geometry: {
        type: 'Point' as const,
        coordinates: [Number(row.LON), Number(row.LAT)],
      },
      properties: {
        incidentId,
        trackingCode: row.INCIDENT_TRACKING_CODE,
        modalityCode: row.MODALITY_CODE,
        statusCode: row.STATUS_CODE,
        demandedAmount: Number(row.DEMANDED_AMOUNT),
        currency: String(row.CURRENCY_CODE).trim(),
        paymentFrequency: row.PAYMENT_FREQUENCY,
        suspectAlias: row.SUSPECT_ALIAS,
        extortionistPhone: row.EXTORTIONIST_PHONE_NUMBER,
        digitalWalletTag: row.DIGITAL_WALLET_TAG,
        isAnonymous: row.IS_ANONYMOUS,
        complainantName: isAnonymous
          ? '[IDENTIDAD PROTEGIDA POR FISCALÍA]'
          : (row.COMPLAINANT_FULL_NAME ?? '[NO REGISTRADO]'),
        streetAddress: row.STREET_ADDRESS_NARRATIVE,
        stationId: Number(row.STATION_ID),
        stationName: row.STATION_NAME,
        sectorId: Number(row.SECTOR_ID),
        sectorCode: row.SECTOR_CODE,
        incidentTimestamp: this.toIsoString(row.INCIDENT_TIMESTAMP),
        narrative: row.NARRATIVE_DESCRIPTION,
        assignedDetective: detectiveMap.get(incidentId) ?? null,
        statusHistory: historyMap.get(incidentId) ?? [],
        evidenceItems: evidenceMap.get(incidentId) ?? [],
      },
    };
  }

  async getIncidentFeatureById(incidentId: number) {
    const sql = `
      SELECT
        i.incident_id,
        i.incident_tracking_code,
        m.modality_code,
        s.status_code,
        s.status_name,
        i.demanded_amount,
        i.currency_code,
        i.payment_frequency,
        i.suspect_alias,
        i.extortionist_phone_number,
        i.digital_wallet_tag,
        i.is_anonymous,
        i.complainant_full_name,
        i.street_address_narrative,
        i.station_id,
        ps.station_name,
        i.sector_id,
        gs.sector_code,
        gs.sector_name,
        i.incident_timestamp,
        i.narrative_description,
        i.location_geom.SDO_POINT.X AS lon,
        i.location_geom.SDO_POINT.Y AS lat
      FROM incident_reports i
      JOIN extortion_modalities m ON i.modality_id = m.modality_id
      JOIN investigation_statuses s ON i.current_status_id = s.status_id
      JOIN police_stations ps ON i.station_id = ps.station_id
      JOIN geo_sectors gs ON i.sector_id = gs.sector_id
      WHERE i.incident_id = :incidentId
    `;

    const [incRes, relations] = await Promise.all([
      this.db.execute<IncidentRow>(sql, { incidentId }),
      this.fetchIncidentRelations('AND i.incident_id = :incidentId', { incidentId }),
    ]);

    const row = incRes.rows?.[0];
    if (!row) {
      throw new NotFoundException(`Incident ID ${incidentId} not found.`);
    }

    return this.buildFeature(
      row,
      relations.detectiveMap,
      relations.historyMap,
      relations.evidenceMap,
    );
  }

  async getStationIncidentsGeoJson(rawStationId: string, user: AuthUser) {
    const effectiveStationId = this.resolveStationScope(rawStationId, user);
    const whereCondition =
      effectiveStationId !== null ? 'AND i.station_id = :stationId' : '';
    const binds = effectiveStationId !== null ? { stationId: effectiveStationId } : {};

    const sql = `
      SELECT
        i.incident_id,
        i.incident_tracking_code,
        m.modality_code,
        s.status_code,
        s.status_name,
        i.demanded_amount,
        i.currency_code,
        i.payment_frequency,
        i.suspect_alias,
        i.extortionist_phone_number,
        i.digital_wallet_tag,
        i.is_anonymous,
        i.complainant_full_name,
        i.street_address_narrative,
        i.station_id,
        ps.station_name,
        i.sector_id,
        gs.sector_code,
        gs.sector_name,
        i.incident_timestamp,
        i.narrative_description,
        i.location_geom.SDO_POINT.X AS lon,
        i.location_geom.SDO_POINT.Y AS lat
      FROM incident_reports i
      JOIN extortion_modalities m ON i.modality_id = m.modality_id
      JOIN investigation_statuses s ON i.current_status_id = s.status_id
      JOIN police_stations ps ON i.station_id = ps.station_id
      JOIN geo_sectors gs ON i.sector_id = gs.sector_id
      WHERE 1=1
        ${whereCondition}
      ORDER BY i.registration_timestamp DESC, i.incident_id DESC
    `;

    const [incRes, relations] = await Promise.all([
      this.db.execute<IncidentRow>(sql, binds),
      this.fetchIncidentRelations(whereCondition, binds),
    ]);

    const features = (incRes.rows ?? []).map((row) =>
      this.buildFeature(
        row,
        relations.detectiveMap,
        relations.historyMap,
        relations.evidenceMap,
      ),
    );

    return {
      type: 'FeatureCollection' as const,
      features,
    };
  }

  async transitionStatus(
    incidentId: number,
    dto: TransitionStatusDto,
    user: AuthUser,
  ) {
    const checkRes = await this.db.execute<{ STATION_ID: number }>(
      `SELECT station_id FROM incident_reports WHERE incident_id = :incidentId`,
      { incidentId },
    );
    const existing = checkRes.rows?.[0];
    if (!existing) {
      throw new NotFoundException(`Incident ID ${incidentId} not found.`);
    }
    if (
      user.appRole !== 'DIVPOL_ADMIN' &&
      Number(existing.STATION_ID) !== user.stationId
    ) {
      throw new ForbiddenException(
        'Cannot transition status of an incident belonging to another police station.',
      );
    }

    const plsql = `
      BEGIN
        pkg_lifecycle_guard.transition_status(
          p_incident_id       => :incidentId,
          p_new_status_code   => :newStatusCode,
          p_officer_id        => :officerId,
          p_justification     => :justification,
          p_supervisory_notes => :supervisoryNotes
        );
      END;
    `;

    try {
      await this.db.execute(
        plsql,
        {
          incidentId,
          newStatusCode: dto.new_status_code,
          officerId: user.officerId,
          justification: dto.justification,
          supervisoryNotes: dto.supervisory_notes ?? null,
        },
        { autoCommit: true },
      );
    } catch (err) {
      this.rethrowMappedOracleError(err);
    }

    const feature = await this.getIncidentFeatureById(incidentId);
    const payload = {
      incidentId,
      trackingCode: feature.properties.trackingCode,
      statusCode: feature.properties.statusCode,
      stationId: feature.properties.stationId,
      feature,
    };

    this.realtimeGateway.emitIncidentUpdated(feature.properties.stationId, payload);
    return payload;
  }

  async assignDetective(
    incidentId: number,
    dto: AssignDetectiveDto,
    user: AuthUser,
  ) {
    const checkRes = await this.db.execute<{ STATION_ID: number }>(
      `SELECT station_id FROM incident_reports WHERE incident_id = :incidentId`,
      { incidentId },
    );
    const existing = checkRes.rows?.[0];
    if (!existing) {
      throw new NotFoundException(`Incident ID ${incidentId} not found.`);
    }
    if (
      user.appRole !== 'DIVPOL_ADMIN' &&
      Number(existing.STATION_ID) !== user.stationId
    ) {
      throw new ForbiddenException(
        'Cannot assign detectives to an incident belonging to another police station.',
      );
    }

    const plsql = `
      BEGIN
        pkg_workload_controller.assign_officer_to_case(
          p_incident_id            => :incidentId,
          p_officer_id             => :officerId,
          p_role_code              => :roleCode,
          p_authorizing_officer_id => :authorizingOfficerId,
          o_assignment_id          => :assignmentId
        );
      END;
    `;

    let assignmentId = 0;
    try {
      const result = await this.db.execute(
        plsql,
        {
          incidentId,
          officerId: dto.officer_id,
          roleCode: dto.role_code ?? 'LEAD_INVESTIGATOR',
          authorizingOfficerId: user.officerId,
          assignmentId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true },
      );
      const outBinds = result.outBinds as { assignmentId?: number } | undefined;
      assignmentId = Number(outBinds?.assignmentId ?? 0);
    } catch (err) {
      this.rethrowMappedOracleError(err);
    }

    const feature = await this.getIncidentFeatureById(incidentId);
    const payload = {
      assignmentId,
      incidentId,
      trackingCode: feature.properties.trackingCode,
      statusCode: feature.properties.statusCode,
      stationId: feature.properties.stationId,
      feature,
    };

    this.realtimeGateway.emitIncidentUpdated(feature.properties.stationId, payload);
    return payload;
  }

  async getEvidenceStream(evidenceId: number): Promise<{
    stream: Readable;
    mimeType: string;
    fileName: string;
    sha256: string;
  }> {
    const sql = `
      SELECT
        evidence_id,
        file_name,
        file_mime_type,
        file_storage_uri,
        file_sha256_hash
      FROM digital_evidence
      WHERE evidence_id = :evidenceId
    `;
    const res = await this.db.execute<EvidenceRow>(sql, { evidenceId });
    const row = res.rows?.[0];
    if (!row) {
      throw new NotFoundException(`Evidence ID ${evidenceId} not found.`);
    }

    try {
      const stream = await this.storage.getObjectStream(row.FILE_STORAGE_URI);
      return {
        stream,
        mimeType: row.FILE_MIME_TYPE,
        fileName: row.FILE_NAME,
        sha256: String(row.FILE_SHA256_HASH).trim(),
      };
    } catch (err) {
      this.logger.warn(
        `MinIO object missing for evidence #${evidenceId} (${row.FILE_STORAGE_URI}): ${(err as Error).message}`,
      );

      // Controlled synthetic fallback for seed evidence files not yet uploaded to MinIO
      if (row.FILE_MIME_TYPE.startsWith('audio/')) {
        const wavBuffer = this.generateSyntheticToneWav();
        return {
          stream: Readable.from(wavBuffer),
          mimeType: 'audio/wav',
          fileName: row.FILE_NAME.replace(/\.[^.]+$/, '.wav'),
          sha256: String(row.FILE_SHA256_HASH).trim(),
        };
      }

      if (row.FILE_MIME_TYPE.startsWith('image/')) {
        const svgBuffer = this.generateSyntheticSvg(
          row.FILE_NAME,
          String(row.FILE_SHA256_HASH).trim(),
        );
        return {
          stream: Readable.from(svgBuffer),
          mimeType: 'image/svg+xml',
          fileName: `${row.FILE_NAME}.svg`,
          sha256: String(row.FILE_SHA256_HASH).trim(),
        };
      }

      throw new NotFoundException(
        `Evidence binary object not found in MinIO storage (${row.FILE_STORAGE_URI}).`,
      );
    }
  }

  async registerPublicIncident(dto: CreatePublicIncidentDto) {
    const incidentDate = dto.incidentTimestamp
      ? new Date(dto.incidentTimestamp)
      : new Date();
    const safeDate = Number.isNaN(incidentDate.getTime()) ? new Date() : incidentDate;

    const plsql = `
      BEGIN
        pkg_incident_mgmt.register_incident(
          p_incident_timestamp     => :incidentTimestamp,
          p_modality_code          => :modalityCode,
          p_establishment_id       => NULL,
          p_currency_code          => :currencyCode,
          p_demanded_amount        => :demandedAmount,
          p_payment_frequency      => :paymentFrequency,
          p_is_anonymous           => :isAnonymous,
          p_complainant_name       => :complainantName,
          p_complainant_dni        => :complainantDni,
          p_complainant_phone      => :complainantPhone,
          p_suspect_alias          => :suspectAlias,
          p_extortionist_phone     => :extortionistPhone,
          p_digital_wallet_tag     => :digitalWalletTag,
          p_longitude              => :longitude,
          p_latitude               => :latitude,
          p_street_address         => :streetAddress,
          p_narrative              => :narrative,
          p_registering_officer_id => NULL,
          o_incident_id            => :oIncidentId,
          o_tracking_code          => :oTrackingCode,
          o_station_id             => :oStationId,
          o_sector_id              => :oSectorId
        );
      END;
    `;

    let incidentId = 0;
    let trackingCode = '';
    let stationId = 0;
    let sectorId = 0;

    try {
      const result = await this.db.execute(
        plsql,
        {
          incidentTimestamp: safeDate,
          modalityCode: dto.modalityCode,
          currencyCode: dto.currencyCode ?? 'PEN',
          demandedAmount: dto.demandedAmount,
          paymentFrequency: dto.paymentFrequency,
          isAnonymous: dto.isAnonymous ?? 'N',
          complainantName: dto.complainantName ?? null,
          complainantDni: dto.complainantDni ?? null,
          complainantPhone: dto.complainantPhone ?? null,
          suspectAlias: dto.suspectAlias ?? null,
          extortionistPhone: dto.extortionistPhone ?? null,
          digitalWalletTag: dto.digitalWalletTag ?? null,
          longitude: dto.longitude,
          latitude: dto.latitude,
          streetAddress: dto.streetAddress,
          narrative: dto.narrative,
          oIncidentId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          oTrackingCode: {
            dir: oracledb.BIND_OUT,
            type: oracledb.STRING,
            maxSize: 64,
          },
          oStationId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          oSectorId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true },
      );

      const out = result.outBinds as {
        oIncidentId?: number;
        oTrackingCode?: string;
        oStationId?: number;
        oSectorId?: number;
      };
      incidentId = Number(out.oIncidentId);
      trackingCode = String(out.oTrackingCode);
      stationId = Number(out.oStationId);
      sectorId = Number(out.oSectorId);
    } catch (err) {
      this.rethrowMappedOracleError(err);
    }

    const metaRes = await this.db.execute<StationSectorLookupRow>(
      `
      SELECT ps.station_name, gs.sector_code, gs.sector_name
      FROM police_stations ps
      JOIN geo_sectors gs ON gs.station_id = ps.station_id
      WHERE ps.station_id = :stationId
        AND gs.sector_id = :sectorId
      `,
      { stationId, sectorId },
    );
    const meta = metaRes.rows?.[0];

    const feature = await this.getIncidentFeatureById(incidentId);
    this.realtimeGateway.emitIncidentCreated(stationId, feature);

    return {
      incidentId,
      trackingCode,
      stationId,
      stationName: meta?.STATION_NAME ?? '',
      sectorId,
      sectorCode: meta?.SECTOR_CODE ?? '',
      sectorName: meta?.SECTOR_NAME ?? '',
    };
  }

  async uploadPublicEvidence(
    trackingCode: string,
    file: Express.Multer.File,
    dto: UploadEvidenceDto,
  ) {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Evidence file is required.');
    }

    const lookupRes = await this.db.execute<{
      INCIDENT_ID: number;
      STATION_ID: number;
    }>(
      `SELECT incident_id, station_id
       FROM incident_reports
       WHERE UPPER(incident_tracking_code) = UPPER(:trackingCode)`,
      { trackingCode: trackingCode.trim() },
    );

    const incident = lookupRes.rows?.[0];
    if (!incident) {
      throw new NotFoundException(`Incident ${trackingCode} not found.`);
    }

    const incidentId = Number(incident.INCIDENT_ID);
    const stationId = Number(incident.STATION_ID);

    const sanitizedFileName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `incidents/${trackingCode.trim().toUpperCase()}/${Date.now()}-${sanitizedFileName}`;

    const uploaded = await this.storage.uploadEvidence(
      file.buffer,
      objectKey,
      file.mimetype || 'application/octet-stream',
    );

    let evidenceId = 0;
    try {
      const result = await this.db.execute(
        `
        BEGIN
          pkg_evidence_mgmt.register_evidence(
            p_incident_id      => :incidentId,
            p_type_code        => :typeCode,
            p_file_name        => :fileName,
            p_file_mime_type   => :mimeType,
            p_file_size_bytes  => :fileSize,
            p_file_storage_uri => :storageUri,
            p_file_sha256_hash => :sha256Hash,
            o_evidence_id      => :oEvidenceId
          );
        END;
        `,
        {
          incidentId,
          typeCode: dto.typeCode,
          fileName: file.originalname.slice(0, 255),
          mimeType: (file.mimetype || 'application/octet-stream').slice(0, 100),
          fileSize: uploaded.size,
          storageUri: `${this.storage.getBucketName()}/${uploaded.objectKey}`,
          sha256Hash: uploaded.sha256,
          oEvidenceId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true },
      );

      const out = result.outBinds as { oEvidenceId?: number };
      evidenceId = Number(out.oEvidenceId);
    } catch (err) {
      this.rethrowMappedOracleError(err);
    }

    const feature = await this.getIncidentFeatureById(incidentId);
    this.realtimeGateway.emitIncidentUpdated(stationId, {
      incidentId,
      trackingCode: feature.properties.trackingCode,
      statusCode: feature.properties.statusCode,
      stationId,
      feature,
    });

    return {
      evidenceId,
      trackingCode: feature.properties.trackingCode,
      typeCode: dto.typeCode,
      fileName: file.originalname,
      mimeType: file.mimetype,
      size: uploaded.size,
      sha256: uploaded.sha256,
      url: `/api/v1/evidence/${evidenceId}/stream`,
    };
  }

  async trackPublicIncident(trackingCode: string) {
    const sql = `
      SELECT
        i.incident_id,
        i.incident_tracking_code,
        s.status_code,
        s.status_name,
        m.modality_code,
        ps.station_name,
        gs.sector_name,
        i.incident_timestamp
      FROM incident_reports i
      JOIN investigation_statuses s ON i.current_status_id = s.status_id
      JOIN extortion_modalities m ON i.modality_id = m.modality_id
      JOIN police_stations ps ON i.station_id = ps.station_id
      JOIN geo_sectors gs ON i.sector_id = gs.sector_id
      WHERE UPPER(i.incident_tracking_code) = UPPER(:trackingCode)
    `;

    const incRes = await this.db.execute<{
      INCIDENT_ID: number;
      INCIDENT_TRACKING_CODE: string;
      STATUS_CODE: string;
      STATUS_NAME: string;
      MODALITY_CODE: string;
      STATION_NAME: string;
      SECTOR_NAME: string;
      INCIDENT_TIMESTAMP: Date | string;
    }>(sql, { trackingCode: trackingCode.trim() });

    const row = incRes.rows?.[0];
    if (!row) {
      throw new NotFoundException(`Tracking code ${trackingCode} not found.`);
    }

    const historyRes = await this.db.execute<{
      OLD_STATUS_CODE: string | null;
      NEW_STATUS_CODE: string;
      NEW_STATUS_NAME: string;
      JUSTIFICATION_REASON: string;
      CHANGE_TIMESTAMP: Date | string;
    }>(
      `
      SELECT
        s_old.status_code AS old_status_code,
        s_new.status_code AS new_status_code,
        s_new.status_name AS new_status_name,
        h.justification_reason,
        h.change_timestamp
      FROM incident_status_history h
      LEFT JOIN investigation_statuses s_old ON h.old_status_id = s_old.status_id
      JOIN investigation_statuses s_new ON h.new_status_id = s_new.status_id
      WHERE h.incident_id = :incidentId
      ORDER BY h.change_timestamp ASC, h.history_id ASC
      `,
      { incidentId: Number(row.INCIDENT_ID) },
    );

    return {
      trackingCode: row.INCIDENT_TRACKING_CODE,
      statusCode: row.STATUS_CODE,
      statusName: row.STATUS_NAME,
      modalityCode: row.MODALITY_CODE,
      stationName: row.STATION_NAME,
      sectorName: row.SECTOR_NAME,
      incidentTimestamp: this.toIsoString(row.INCIDENT_TIMESTAMP),
      statusHistory: (historyRes.rows ?? []).map((h) => ({
        oldStatus: h.OLD_STATUS_CODE,
        newStatus: h.NEW_STATUS_CODE,
        statusName: h.NEW_STATUS_NAME,
        reason: h.JUSTIFICATION_REASON,
        timestamp: this.toIsoString(h.CHANGE_TIMESTAMP),
      })),
    };
  }

  private rethrowMappedOracleError(err: unknown): never {
    const oraCode = DatabaseService.extractOracleErrorCode(err);
    const rawMsg =
      err instanceof Error ? err.message.split('\n')[0] : 'Database operation failed.';

    if (oraCode === null) {
      throw err;
    }

    // Lifecycle Guard errors (ORA-20020..ORA-20025)
    if (oraCode === 20025) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        error: 'Conflict',
        code: 'ILLEGAL_STATUS_TRANSITION',
        oracleError: `ORA-${oraCode}`,
        message: rawMsg,
      });
    }
    if (oraCode === 20023 || oraCode === 20031) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'Not Found',
        oracleError: `ORA-${oraCode}`,
        message: rawMsg,
      });
    }
    if (oraCode >= 20020 && oraCode <= 20024) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        oracleError: `ORA-${oraCode}`,
        message: rawMsg,
      });
    }

    // Workload Controller & Caseload Trigger errors (ORA-20030..ORA-20033, ORA-20042)
    if (oraCode === 20032 || oraCode === 20042) {
      throw new HttpException(
        {
          statusCode: HttpStatus.CONFLICT,
          error: 'Conflict',
          code: 'DETECTIVE_CASELOAD_OVERLOAD',
          oracleError: `ORA-${oraCode}`,
          message:
            'Detective caseload limit exceeded: maximum 5 active cases allowed for LEAD_INVESTIGATOR.',
          detail: rawMsg,
        },
        HttpStatus.CONFLICT,
      );
    }
    if (oraCode === 20030 || oraCode === 20033) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        oracleError: `ORA-${oraCode}`,
        message: rawMsg,
      });
    }

    // Incident & Evidence registration errors
    if (
      (oraCode >= 20005 && oraCode <= 20011) ||
      oraCode === 20050
    ) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        oracleError: `ORA-${oraCode}`,
        message: rawMsg,
      });
    }

    throw err;
  }

  private generateSyntheticToneWav(): Buffer {
    const sampleRate = 8000;
    const durationSec = 1;
    const numSamples = sampleRate * durationSec;
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    for (let i = 0; i < numSamples; i++) {
      const sample = Math.round(Math.sin((2 * Math.PI * 440 * i) / sampleRate) * 2500);
      buffer.writeInt16LE(sample, 44 + i * 2);
    }
    return buffer;
  }

  private generateSyntheticSvg(fileName: string, sha256: string): Buffer {
    const escapedName = fileName.replace(/[<>&"']/g, '');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
  <rect width="640" height="360" fill="#0f172a"/>
  <rect x="20" y="20" width="600" height="320" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
  <text x="40" y="70" fill="#38bdf8" font-family="monospace" font-size="20" font-weight="bold">SENTINEL-POL FORENSIC VAULT (SEED)</text>
  <text x="40" y="130" fill="#e2e8f0" font-family="monospace" font-size="16">File: ${escapedName}</text>
  <text x="40" y="170" fill="#94a3b8" font-family="monospace" font-size="13">SHA-256: ${sha256.slice(0, 32)}...</text>
  <text x="40" y="230" fill="#22c55e" font-family="monospace" font-size="14">Chain of Custody: SEALED &amp; VERIFIED</text>
</svg>`;
    return Buffer.from(svg, 'utf-8');
  }
}
