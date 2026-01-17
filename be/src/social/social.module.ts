import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { SocialService } from './social.service';
import { SocialController } from './social.controller';

@Module({
    imports: [TypeOrmModule.forFeature([User])],
    providers: [SocialService],
    controllers: [SocialController],
    exports: [SocialService],
})
export class SocialModule { }
