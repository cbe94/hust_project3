import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Post } from '../posts/post.entity';

@Injectable()
export class SearchService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
        @InjectRepository(Post)
        private postsRepository: Repository<Post>,
    ) { }

    async search(query: string): Promise<{ users: User[]; posts: Post[] }> {
        const searchTerm = `%${query.toLowerCase()}%`;

        // Search users by username or fullName (case-insensitive)
        const users = await this.usersRepository
            .createQueryBuilder('user')
            .where('LOWER(user.username) LIKE :searchTerm', { searchTerm })
            .orWhere('LOWER(user.fullName) LIKE :searchTerm', { searchTerm })
            .leftJoinAndSelect('user.following', 'following')
            .leftJoinAndSelect('user.followers', 'followers')
            .take(10)
            .getMany();

        // Remove password from users
        const usersWithoutPassword = users.map(({ password, ...user }) => user);

        // Search posts by content (case-insensitive)
        const posts = await this.postsRepository
            .createQueryBuilder('post')
            .where('LOWER(post.content) LIKE :searchTerm', { searchTerm })
            .leftJoinAndSelect('post.author', 'author')
            .leftJoinAndSelect('post.likedBy', 'likedBy')
            .leftJoinAndSelect('post.sharedBy', 'sharedBy')
            .leftJoinAndSelect('post.comments', 'comments')
            .orderBy('post.createdAt', 'DESC')
            .take(20)
            .getMany();

        return {
            users: usersWithoutPassword as User[],
            posts,
        };
    }
}

