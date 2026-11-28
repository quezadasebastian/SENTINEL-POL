import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import oracledb from 'oracledb';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: oracledb.Pool | null = null;
  private isDestroyed = false;
  private initPromise: Promise<void> | null = null;
  private retryTimer: NodeJS.Timeout | null = null;

  constructor(private readonly configService: ConfigService) {
    // Enforce Oracle Thin Mode defaults: objects & CLOBs as strings
    try {
      (oracledb as unknown as { outFormat: number }).outFormat = oracledb.OUT_FORMAT_OBJECT;
      (oracledb as unknown as { fetchAsString: number[] }).fetchAsString = [oracledb.CLOB];
      (oracledb as unknown as { autoCommit: boolean }).autoCommit = false;
    } catch (err) {
      this.logger.warn(`Could not set global oracledb defaults: ${(err as Error).message}`);
    }
  }

  async onModuleInit(): Promise<void> {
    // Attempt initial connection with short timeout; if Oracle in Docker is still booting,
    // continue exponential backoff retries in the background without blocking HTTP startup.
    await this.tryCreatePoolOnce();
    if (!this.pool && !this.isDestroyed) {
      this.scheduleRetry(1);
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.isDestroyed = true;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.pool) {
      try {
        await this.pool.close(2);
        this.logger.log('Oracle Thin Mode connection pool closed.');
      } catch (err) {
        this.logger.warn(`Error closing Oracle pool: ${(err as Error).message}`);
      } finally {
        this.pool = null;
      }
    }
  }

  private getPoolConfig(): oracledb.PoolAttributes {
    return {
      user: this.configService.get<string>('ORACLE_USER', 'sentinel_admin'),
      password: this.configService.get<string>('ORACLE_PASSWORD', 'SENTINELPOL'),
      connectString: this.configService.get<string>(
        'ORACLE_CONNECT_STRING',
        'localhost:1521/FREEPDB1',
      ),
      poolMin: 2,
      poolMax: 16,
      poolIncrement: 2,
      poolTimeout: 60,
    };
  }

  private async tryCreatePoolOnce(): Promise<boolean> {
    if (this.pool) {
      return true;
    }
    if (this.initPromise) {
      await this.initPromise;
      return Boolean(this.pool);
    }

    this.initPromise = (async () => {
      const cfg = this.getPoolConfig();
      try {
        this.pool = await oracledb.createPool(cfg);
        this.logger.log(
          `Oracle 23ai Thin Mode pool connected (${cfg.user}@${cfg.connectString})`,
        );
      } catch (err) {
        this.pool = null;
        this.logger.warn(
          `Oracle Thin Mode pool connection attempt failed: ${(err as Error).message}`,
        );
      } finally {
        this.initPromise = null;
      }
    })();

    await this.initPromise;
    return Boolean(this.pool);
  }

  private scheduleRetry(attempt: number): void {
    if (this.isDestroyed || this.pool) {
      return;
    }
    const maxDelayMs = 30_000;
    const delayMs = Math.min(1000 * Math.pow(2, Math.min(attempt - 1, 5)), maxDelayMs);

    this.logger.log(
      `Scheduling Oracle pool reconnect attempt #${attempt} in ${delayMs}ms...`,
    );

    this.retryTimer = setTimeout(async () => {
      this.retryTimer = null;
      if (this.isDestroyed) {
        return;
      }
      const connected = await this.tryCreatePoolOnce();
      if (!connected && !this.isDestroyed) {
        this.scheduleRetry(attempt + 1);
      }
    }, delayMs);
    this.retryTimer.unref();
  }

  isConnected(): boolean {
    return this.pool !== null;
  }

  async getConnection(): Promise<oracledb.Connection> {
    if (!this.pool) {
      const ok = await this.tryCreatePoolOnce();
      if (!ok || !this.pool) {
        throw new ServiceUnavailableException(
          'Oracle Database connection pool is currently initializing. Retry shortly.',
        );
      }
    }
    return this.pool.getConnection();
  }

  async ping(): Promise<boolean> {
    if (!this.pool) {
      const ok = await this.tryCreatePoolOnce();
      if (!ok) {
        return false;
      }
    }
    let conn: oracledb.Connection | null = null;
    try {
      conn = await this.pool!.getConnection();
      await conn.execute('SELECT 1 FROM DUAL');
      return true;
    } catch {
      return false;
    } finally {
      if (conn) {
        await conn.close().catch(() => undefined);
      }
    }
  }

  async execute<T = Record<string, unknown>>(
    sql: string,
    binds: oracledb.BindParameters = {},
    options: oracledb.ExecuteOptions = {},
  ): Promise<oracledb.Result<T>> {
    const conn = await this.getConnection();
    try {
      const execOptions: oracledb.ExecuteOptions = {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
        autoCommit: true,
        ...options,
      };
      return await conn.execute<T>(sql, binds, execOptions);
    } finally {
      await conn.close().catch((err) =>
        this.logger.warn(`Failed closing Oracle connection: ${(err as Error).message}`),
      );
    }
  }

  async executeInTransaction<T>(
    work: (conn: oracledb.Connection) => Promise<T>,
  ): Promise<T> {
    const conn = await this.getConnection();
    try {
      const result = await work(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => undefined);
      throw err;
    } finally {
      await conn.close().catch((err) =>
        this.logger.warn(`Failed closing Oracle connection: ${(err as Error).message}`),
      );
    }
  }

  async withCursor<T = Record<string, unknown>>(
    sql: string,
    binds: oracledb.BindParameters,
    cursorKey: string,
  ): Promise<T[]> {
    const conn = await this.getConnection();
    let resultSet: oracledb.ResultSet<T> | undefined;
    try {
      const result = await conn.execute<T>(sql, binds, {
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      });
      const outBinds = result.outBinds as Record<string, unknown> | undefined;
      resultSet = outBinds?.[cursorKey] as oracledb.ResultSet<T> | undefined;
      if (!resultSet) {
        return [];
      }

      const rows: T[] = [];
      let batch: T[];
      do {
        batch = await resultSet.getRows(500);
        if (batch.length > 0) {
          rows.push(...batch);
        }
      } while (batch.length === 500);

      return rows;
    } finally {
      if (resultSet) {
        await resultSet.close().catch(() => undefined);
      }
      await conn.close().catch((err) =>
        this.logger.warn(`Failed closing Oracle connection: ${(err as Error).message}`),
      );
    }
  }

  static extractOracleErrorCode(err: unknown): number | null {
    if (!err || typeof err !== 'object') {
      return null;
    }
    const maybeErr = err as { errorNum?: number; message?: string };
    if (typeof maybeErr.errorNum === 'number' && maybeErr.errorNum > 0) {
      return maybeErr.errorNum;
    }
    if (typeof maybeErr.message === 'string') {
      const match = /ORA-(\d{5})/i.exec(maybeErr.message);
      if (match) {
        return Number(match[1]);
      }
    }
    return null;
  }
}
