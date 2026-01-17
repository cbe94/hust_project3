import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { User } from '../users/user.entity';
import { PostsService } from '../posts/posts.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class CommentsService {
    constructor(
        @InjectRepository(Comment)
        private commentsRepository: Repository<Comment>,
        private postsService: PostsService,
        private notificationsService: NotificationsService,
        private notificationsGateway: NotificationsGateway,
    ) { }

    async create(createCommentDto: CreateCommentDto, author: User): Promise<Comment> {
        const post = await this.postsService.findOne(createCommentDto.postId);
        const comment = this.commentsRepository.create({
            content: createCommentDto.content,
            author,
            post,
        });
        const savedComment = await this.commentsRepository.save(comment);

        // Create notification for post author if not commenting on own post
        if (post.author.id !== author.id) {
            const notification = await this.notificationsService.createNotification(
                'comment',
                author,
                post.author,
                post,
                savedComment,
            );

            // Send real-time notification via socket
            if (notification) {
                await this.notificationsGateway.sendNotificationToUser(post.author.id, {
                    id: notification.id,
                    type: notification.type,
                    fromUser: {
                        id: author.id,
                        username: author.username,
                        fullName: author.fullName,
                        avatar: author.avatar,
                    },
                    post: {
                        id: post.id,
                        content: post.content.substring(0, 50) + '...',
                    },
                    comment: {
                        id: savedComment.id,
                        content: savedComment.content,
                    },
                    read: notification.read,
                    createdAt: notification.createdAt,
                });
            }
        }

        return savedComment;
    }

    async findByPost(postId: string): Promise<Comment[]> {
        return this.commentsRepository.find({
            where: { post: { id: postId } },
            order: { createdAt: 'ASC' },
            relations: ['author'],
        });
    }

    async remove(id: string, user: User): Promise<void> {
        const comment = await this.commentsRepository.findOne({
            where: { id },
            relations: ['author'],
        });
        if (!comment) {
            throw new NotFoundException(`Comment with ID ${id} not found`);
        }
        if (comment.author.id !== user.id) {
            throw new ForbiddenException('You can only delete your own comments');
        }
        await this.commentsRepository.remove(comment);
    }
}
