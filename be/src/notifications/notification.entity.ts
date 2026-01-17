import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';
import { Comment } from '../comments/comment.entity';

@Entity('notifications')
export class Notification {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        type: 'enum',
        enum: ['like', 'comment', 'follow', 'message'],
    })
    type: 'like' | 'comment' | 'follow' | 'message';

    @ManyToOne(() => User, { eager: true })
    fromUser: User;

    @ManyToOne(() => User)
    toUser: User;

    @ManyToOne(() => Post, { nullable: true, onDelete: 'CASCADE' })
    post: Post | null;

    @ManyToOne(() => Comment, { nullable: true, onDelete: 'CASCADE' })
    comment: Comment | null;

    @Column({ default: false })
    read: boolean;

    @CreateDateColumn()
    createdAt: Date;
}

