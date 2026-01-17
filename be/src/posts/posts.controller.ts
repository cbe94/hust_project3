import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Delete,
    UseGuards,
    Request,
} from '@nestjs/common';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('posts')
export class PostsController {
    constructor(private readonly postsService: PostsService) { }

    @UseGuards(JwtAuthGuard)
    @Post()
    create(@Body() createPostDto: CreatePostDto, @Request() req) {
        return this.postsService.create(createPostDto, req.user);
    }

    @Get()
    findAll() {
        return this.postsService.findAll();
    }

    @UseGuards(JwtAuthGuard)
    @Get('feed')
    getFeed(@Request() req) {
        return this.postsService.getFeed(req.user);
    }

    @Get('explore')
    getExplore() {
        return this.postsService.getExplore();
    }

    @Get('trends')
    getTrends() {
        return this.postsService.getTrends();
    }

    @UseGuards(JwtAuthGuard)
    @Get('bookmarks')
    getBookmarks(@Request() req) {
        return this.postsService.getBookmarkedPosts(req.user);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.postsService.findOne(id);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/like')
    like(@Param('id') id: string, @Request() req) {
        return this.postsService.like(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/unlike')
    unlike(@Param('id') id: string, @Request() req) {
        return this.postsService.unlike(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/share')
    share(@Param('id') id: string, @Request() req) {
        return this.postsService.share(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/unshare')
    unshare(@Param('id') id: string, @Request() req) {
        return this.postsService.unshare(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/bookmark')
    bookmark(@Param('id') id: string, @Request() req) {
        return this.postsService.bookmark(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Post(':id/unbookmark')
    unbookmark(@Param('id') id: string, @Request() req) {
        return this.postsService.unbookmark(id, req.user);
    }

    @UseGuards(JwtAuthGuard)
    @Delete(':id')
    remove(@Param('id') id: string, @Request() req) {
        return this.postsService.remove(id, req.user);
    }
}
