import { Controller, Get, Post, Body, Param, UseGuards, Request, Put } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
    constructor(private readonly messagesService: MessagesService) { }

    @Post()
    async createMessage(@Request() req, @Body() createMessageDto: CreateMessageDto) {
        return this.messagesService.createMessage(req.user.id, createMessageDto);
    }

    @Get('conversations')
    async getConversations(@Request() req) {
        return this.messagesService.getConversations(req.user.id);
    }

    @Get('conversations/:userId')
    async getMessages(@Request() req, @Param('userId') userId: string) {
        return this.messagesService.getMessages(req.user.id, userId);
    }

    @Put(':id/read')
    async markAsRead(@Request() req, @Param('id') id: string) {
        await this.messagesService.markAsRead(id, req.user.id);
        return { success: true };
    }

    @Put('conversations/:userId/read')
    async markConversationAsRead(@Request() req, @Param('userId') userId: string) {
        await this.messagesService.markConversationAsRead(req.user.id, userId);
        return { success: true };
    }

    @Get('unread-count')
    async getUnreadCount(@Request() req) {
        const count = await this.messagesService.getUnreadCount(req.user.id);
        return { count };
    }
}

