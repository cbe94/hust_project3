import {
    Controller,
    Post,
    Get,
    Param,
    UseGuards,
    Request,
} from '@nestjs/common';
import { SocialService } from './social.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('social')
@UseGuards(JwtAuthGuard)
export class SocialController {
    constructor(private readonly socialService: SocialService) { }

    @Post('follow/:id')
    follow(@Param('id') id: string, @Request() req) {
        return this.socialService.follow(id, req.user);
    }

    @Post('unfollow/:id')
    unfollow(@Param('id') id: string, @Request() req) {
        return this.socialService.unfollow(id, req.user);
    }

    @Post('block/:id')
    block(@Param('id') id: string, @Request() req) {
        return this.socialService.block(id, req.user);
    }

    @Post('unblock/:id')
    unblock(@Param('id') id: string, @Request() req) {
        return this.socialService.unblock(id, req.user);
    }

    @Get('who-to-follow')
    getWhoToFollow(@Request() req) {
        return this.socialService.getWhoToFollow(req.user);
    }
}
