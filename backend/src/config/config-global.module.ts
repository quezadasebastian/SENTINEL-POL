import { Global, Module } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { RedisService } from './redis.service';
import { StorageService } from './storage.service';

@Global()
@Module({
  providers: [DatabaseService, StorageService, RedisService],
  exports: [DatabaseService, StorageService, RedisService],
})
export class ConfigGlobalModule {}
