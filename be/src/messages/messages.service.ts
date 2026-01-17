import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './message.entity';
import { User } from '../users/user.entity';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessagesService {
    constructor(
        @InjectRepository(Message)
        private messagesRepository: Repository<Message>,
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    async createMessage(senderId: string, createMessageDto: CreateMessageDto): Promise<Message> {
        const sender = await this.usersRepository.findOne({ 
            where: { id: senderId },
            relations: ['blockedUsers'],
        });
        const receiver = await this.usersRepository.findOne({ 
            where: { id: createMessageDto.receiverId },
            relations: ['blockedUsers'],
        });

        if (!sender || !receiver) {
            throw new NotFoundException('User not found');
        }

        // Check if sender is blocked by receiver
        if (receiver.blockedUsers?.some(u => u.id === senderId)) {
            throw new ForbiddenException('You are blocked by this user');
        }

        // Check if receiver is blocked by sender
        if (sender.blockedUsers?.some(u => u.id === createMessageDto.receiverId)) {
            throw new ForbiddenException('You have blocked this user');
        }

        const message = this.messagesRepository.create({
            sender,
            receiver,
            content: createMessageDto.content,
            read: false,
        });

        return this.messagesRepository.save(message);
    }

    async getConversations(userId: string): Promise<Array<{ user: User; lastMessage: Message; unreadCount: number }>> {
        // Get all messages where user is sender or receiver
        const messages = await this.messagesRepository.find({
            where: [
                { sender: { id: userId } },
                { receiver: { id: userId } },
            ],
            relations: ['sender', 'receiver'],
            order: { createdAt: 'DESC' },
        });

        // Group by conversation partner
        const conversationsMap = new Map<string, { user: User; lastMessage: Message; unreadCount: number }>();

        for (const message of messages) {
            const partnerId = message.sender.id === userId ? message.receiver.id : message.sender.id;
            const partner = message.sender.id === userId ? message.receiver : message.sender;

            if (!conversationsMap.has(partnerId)) {
                conversationsMap.set(partnerId, {
                    user: partner,
                    lastMessage: message,
                    unreadCount: 0,
                });
            }

            const conversation = conversationsMap.get(partnerId)!;
            if (!conversation.lastMessage || message.createdAt > conversation.lastMessage.createdAt) {
                conversation.lastMessage = message;
            }

            // Count unread messages from this partner
            if (message.receiver.id === userId && !message.read) {
                conversation.unreadCount++;
            }
        }

        return Array.from(conversationsMap.values()).sort((a, b) => 
            b.lastMessage.createdAt.getTime() - a.lastMessage.createdAt.getTime()
        );
    }

    async getMessages(userId: string, otherUserId: string): Promise<Message[]> {
        // Verify users exist
        const otherUser = await this.usersRepository.findOne({ where: { id: otherUserId } });
        if (!otherUser) {
            throw new NotFoundException('User not found');
        }

        return this.messagesRepository.find({
            where: [
                { sender: { id: userId }, receiver: { id: otherUserId } },
                { sender: { id: otherUserId }, receiver: { id: userId } },
            ],
            relations: ['sender', 'receiver'],
            order: { createdAt: 'ASC' },
        });
    }

    async markAsRead(messageId: string, userId: string): Promise<void> {
        const message = await this.messagesRepository.findOne({
            where: { id: messageId, receiver: { id: userId } },
        });

        if (message && !message.read) {
            message.read = true;
            message.readAt = new Date();
            await this.messagesRepository.save(message);
        }
    }

    async markConversationAsRead(userId: string, otherUserId: string): Promise<void> {
        await this.messagesRepository.update(
            { receiver: { id: userId }, sender: { id: otherUserId }, read: false },
            { read: true, readAt: new Date() },
        );
    }

    async getUnreadCount(userId: string): Promise<number> {
        return this.messagesRepository.count({
            where: { receiver: { id: userId }, read: false },
        });
    }
}

