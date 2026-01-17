import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToMany,
    JoinTable,
} from 'typeorm';

import { Post } from '../posts/post.entity';

@Entity('users')
export class User {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    email: string;

    @Column({ unique: true })
    username: string;

    @Column()
    password: string;

    @Column({ nullable: true })
    fullName: string;

    @Column({ nullable: true })
    avatar: string;

    @Column({ nullable: true })
    coverImage: string;

    @Column({ nullable: true })
    bio: string;

    @Column({ nullable: true })
    location: string;

    @Column({ nullable: true })
    website: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToMany(() => User, (user) => user.followers)
    @JoinTable({
        name: 'user_follows',
        joinColumn: { name: 'followerId', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'followingId', referencedColumnName: 'id' },
    })
    following: User[];

    @ManyToMany(() => User, (user) => user.following)
    followers: User[];

    @ManyToMany(() => User)
    @JoinTable({
        name: 'user_blocks',
        joinColumn: { name: 'blockerId', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'blockedId', referencedColumnName: 'id' },
    })
    blockedUsers: User[];

    @ManyToMany(() => Post, (post) => post.likedBy)
    likedPosts: Post[];

    @ManyToMany(() => Post, (post) => post.bookmarkedBy)
    bookmarkedPosts: Post[];
}
