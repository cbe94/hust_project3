import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';
import { Comment } from '../comments/comment.entity';

@Injectable()
export class NotificationsService {
    constructor(
        @InjectRepository(Notification)
        private notificationsRepository: Repository<Notification>,
    ) { }

    async createNotification(
        type: 'like' | 'comment' | 'follow' | 'message',
        fromUser: User,
        toUser: User,
        post?: Post,
        comment?: Comment,
    ): Promise<Notification | null> {
        // Don't create notification if user is notifying themselves
        if (!toUser || fromUser.id === toUser.id) {
            return null;
        }

        const notification = this.notificationsRepository.create({
            type,
            fromUser,
            toUser,
            post: post || null,
            comment: comment || null,
            read: false,
        });

        return this.notificationsRepository.save(notification);
    }

    async getUserNotifications(userId: string): Promise<Notification[]> {
        return this.notificationsRepository.find({
            where: { toUser: { id: userId } },
            relations: ['fromUser', 'post', 'comment'],
            order: { createdAt: 'DESC' },
            take: 50,
        });
    }

    async markAsRead(notificationId: string, userId: string): Promise<void> {
        const notification = await this.notificationsRepository.findOne({
            where: { id: notificationId, toUser: { id: userId } },
        });

        if (notification) {
            notification.read = true;
            await this.notificationsRepository.save(notification);
        }
    }

    async markAllAsRead(userId: string): Promise<void> {
        await this.notificationsRepository.update(
            { toUser: { id: userId }, read: false },
            { read: true },
        );
    }

    async getUnreadCount(userId: string): Promise<number> {
        return this.notificationsRepository.count({
            where: { toUser: { id: userId }, read: false },
        });
    }
}

