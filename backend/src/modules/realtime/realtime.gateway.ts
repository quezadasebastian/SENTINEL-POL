import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthUser } from '../auth/interfaces/auth-user.interface';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Socket ${client.id} rejected: missing JWT token`);
        client.disconnect(true);
        return;
      }

      const secret = this.configService.get<string>(
        'JWT_SECRET',
        'sentinel-pol-dev-jwt-secret-2026',
      );
      const user = await this.jwtService.verifyAsync<AuthUser>(token, { secret });

      client.data.user = user;

      const stationRoom = `station:${user.stationId}`;
      await client.join(stationRoom);

      if (user.appRole === 'DIVPOL_ADMIN') {
        await client.join('role:DIVPOL_ADMIN');
      }

      this.logger.log(
        `Socket ${client.id} connected (${user.username} -> ${stationRoom}${
          user.appRole === 'DIVPOL_ADMIN' ? ', role:DIVPOL_ADMIN' : ''
        })`,
      );
    } catch (err) {
      this.logger.warn(
        `Socket ${client.id} authentication failed: ${(err as Error).message}`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const user = client.data?.user as AuthUser | undefined;
    this.logger.debug(
      `Socket ${client.id} disconnected${user ? ` (${user.username})` : ''}`,
    );
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.replace(/^Bearer\s+/i, '').trim();
    }

    const queryToken = client.handshake.query?.token;
    if (typeof queryToken === 'string' && queryToken.trim().length > 0) {
      return queryToken.replace(/^Bearer\s+/i, '').trim();
    }

    const headerAuth = client.handshake.headers?.authorization;
    if (typeof headerAuth === 'string' && headerAuth.trim().length > 0) {
      return headerAuth.replace(/^Bearer\s+/i, '').trim();
    }

    return null;
  }

  emitIncidentCreated(stationId: number, feature: unknown): void {
    if (!this.server) {
      return;
    }
    this.server
      .to(`station:${stationId}`)
      .to('role:DIVPOL_ADMIN')
      .emit('incident:created', feature);
  }

  emitIncidentUpdated(stationId: number, payload: unknown): void {
    if (!this.server) {
      return;
    }
    this.server
      .to(`station:${stationId}`)
      .to('role:DIVPOL_ADMIN')
      .emit('incident:updated', payload);
  }
}
