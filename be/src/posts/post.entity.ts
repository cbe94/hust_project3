import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    ManyToMany,
    JoinTable,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Comment } from '../comments/comment.entity';
import { Hashtag } from './hashtag.entity';

@Entity('posts')
export class Post {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('text')
    content: string;

    @Column({ nullable: true })
    imageUrl: string;

    @ManyToOne(() => User, { eager: true })
    author: User;

    @OneToMany(() => Comment, (comment) => comment.post)
    comments: Comment[];

    @ManyToMany(() => User, (user) => user.likedPosts)
    @JoinTable({ name: 'post_likes' })
    likedBy: User[];

    @ManyToMany(() => User)
    @JoinTable({ name: 'post_shares' })
    sharedBy: User[];

    @ManyToMany(() => User)
    @JoinTable({ name: 'post_bookmarks' })
    bookmarkedBy: User[];

    @ManyToMany(() => Hashtag, (hashtag) => hashtag.posts)
    @JoinTable({ name: 'post_hashtags' })
    hashtags: Hashtag[];

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
