import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ConfigGlobalModule } from './config/config-global.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { IncidentsModule } from './modules/incidents/incidents.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { StationsModule } from './modules/stations/stations.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ConfigGlobalModule,
    AuthModule,
    RealtimeModule,
    StationsModule,
    IncidentsModule,
    AnalyticsModule,
    HealthModule,
  ],
})
export class AppModule {}
