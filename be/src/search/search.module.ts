import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';
import { SearchService } from './search.service';
import { SearchController } from './search.controller';

@Module({
    imports: [TypeOrmModule.forFeature([User, Post])],
    controllers: [SearchController],
    providers: [SearchService],
    exports: [SearchService],
})
export class SearchModule { }

