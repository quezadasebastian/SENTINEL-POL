import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import * as Minio from 'minio';
import { Readable } from 'stream';

export interface UploadedEvidenceResult {
  sha256: string;
  objectKey: string;
  size: number;
}

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: Minio.Client;
  private readonly bucket: string;
  private bucketReady = false;

  constructor(private readonly configService: ConfigService) {
    const endPoint = this.configService.get<string>('MINIO_ENDPOINT', 'localhost');
    const port = Number(this.configService.get<string>('MINIO_PORT', '9000'));
    const useSSL =
      this.configService.get<string>('MINIO_USE_SSL', 'false').toLowerCase() === 'true';
    const accessKey = this.configService.get<string>('MINIO_ACCESS_KEY', 'minioadmin');
    const secretKey = this.configService.get<string>('MINIO_SECRET_KEY', 'minioadmin');
    this.bucket = this.configService.get<string>('MINIO_BUCKET', 'sentinel-evidence');

    this.client = new Minio.Client({
      endPoint,
      port,
      useSSL,
      accessKey,
      secretKey,
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureBucket();
    } catch (err) {
      this.logger.warn(
        `MinIO bucket initialization deferred (${this.bucket}): ${(err as Error).message}`,
      );
    }
  }

  async ensureBucket(): Promise<void> {
    if (this.bucketReady) {
      return;
    }
    const exists = await this.client.bucketExists(this.bucket);
    if (!exists) {
      await this.client.makeBucket(this.bucket, 'us-east-1');
      this.logger.log(`Created MinIO bucket: ${this.bucket}`);
    }
    this.bucketReady = true;
  }

  getBucketName(): string {
    return this.bucket;
  }

  normalizeObjectKey(uriOrKey: string): string {
    let normalized = uriOrKey.trim().replace(/^\/+/, '');
    const bucketPrefix = `${this.bucket}/`;
    if (normalized.startsWith(bucketPrefix)) {
      normalized = normalized.slice(bucketPrefix.length);
    }
    return normalized;
  }

  async uploadEvidence(
    buffer: Buffer,
    objectKey: string,
    mimeType: string,
  ): Promise<UploadedEvidenceResult> {
    await this.ensureBucket();
    const normalizedKey = this.normalizeObjectKey(objectKey);
    const sha256 = createHash('sha256').update(buffer).digest('hex').toLowerCase();

    await this.client.putObject(this.bucket, normalizedKey, buffer, buffer.length, {
      'Content-Type': mimeType || 'application/octet-stream',
      'X-Amz-Meta-Sha256': sha256,
    });

    return {
      sha256,
      objectKey: normalizedKey,
      size: buffer.length,
    };
  }

  async getObjectStream(objectKey: string): Promise<Readable> {
    const normalizedKey = this.normalizeObjectKey(objectKey);
    return this.client.getObject(this.bucket, normalizedKey);
  }
}
