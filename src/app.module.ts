import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from './config/config.module';

import { LocationsModule } from './locations/locations.module';
import { UsersModule } from './users/users.module';

@Module({ imports: [ConfigModule, AuthModule, LocationsModule, UsersModule] })
export class AppModule {}
