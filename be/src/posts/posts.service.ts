import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
import { Post } from './post.entity';
import { Hashtag } from './hashtag.entity';
import { CreatePostDto } from './dto/create-post.dto';
import { User } from '../users/user.entity';

@Injectable()
export class PostsService {
    constructor(
        @InjectRepository(Post)
        private postsRepository: Repository<Post>,
        @InjectRepository(Hashtag)
        private hashtagsRepository: Repository<Hashtag>,
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    async create(createPostDto: CreatePostDto, author: User): Promise<Post> {
        const post = this.postsRepository.create({
            ...createPostDto,
            author,
        });

        // Extract hashtags
        const hashtags = this.extractHashtags(createPostDto.content);
        if (hashtags.length > 0) {
            const hashtagEntities = await Promise.all(
                hashtags.map(async (name) => {
                    let hashtag = await this.hashtagsRepository.findOne({ where: { name } });
                    if (!hashtag) {
                        hashtag = this.hashtagsRepository.create({ name, useCount: 1 });
                    } else {
                        hashtag.useCount += 1;
                    }
                    return this.hashtagsRepository.save(hashtag);
                }),
            );
            post.hashtags = hashtagEntities;
        }

        return this.postsRepository.save(post);
    }

    private extractHashtags(content: string): string[] {
        const regex = /#(\w+)/g;
        const matches = content.match(regex);
        return matches ? matches.map((match) => match.toLowerCase().substring(1)) : [];
    }

    async findAll(): Promise<Post[]> {
        return this.postsRepository.find({
            order: { createdAt: 'DESC' },
            relations: ['author', 'likedBy', 'sharedBy', 'bookmarkedBy', 'comments', 'comments.author'],
        });
    }

    async getFeed(user: User): Promise<Post[]> {
        // Get user with blockedUsers relation
        const currentUser = await this.usersRepository.findOne({
            where: { id: user.id },
            relations: ['blockedUsers'],
        });

        if (!currentUser) {
            throw new NotFoundException('User not found');
        }

        // Exclude blocked users only (no follow filter - everyone can see all posts except blocked)
        const blockedIds = currentUser.blockedUsers.map(u => u.id);

        // Find all posts excluding blocked users
        const posts = await this.postsRepository.find({
            order: { createdAt: 'DESC' },
            relations: ['author', 'likedBy', 'sharedBy', 'bookmarkedBy', 'comments', 'comments.author'],
        });

        // Filter out posts from blocked users
        return posts.filter(post => !blockedIds.includes(post.author.id));
    }

    async findOne(id: string): Promise<Post> {
        const post = await this.postsRepository.findOne({
            where: { id },
            relations: ['author', 'likedBy', 'sharedBy', 'bookmarkedBy', 'hashtags', 'comments', 'comments.author'],
        });
        if (!post) {
            throw new NotFoundException(`Post with ID ${id} not found`);
        }
        return post;
    }

    async like(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        if (post.likedBy.some((u) => u.id === user.id)) {
            throw new BadRequestException('Already liked this post');
        }
        post.likedBy.push(user);
        await this.postsRepository.save(post);
    }

    async unlike(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        post.likedBy = post.likedBy.filter((u) => u.id !== user.id);
        await this.postsRepository.save(post);
    }

    async share(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        if (post.sharedBy.some((u) => u.id === user.id)) {
            throw new BadRequestException('Already shared this post');
        }
        post.sharedBy.push(user);
        await this.postsRepository.save(post);
    }

    async unshare(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        post.sharedBy = post.sharedBy.filter((u) => u.id !== user.id);
        await this.postsRepository.save(post);
    }

    async bookmark(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        if (post.bookmarkedBy.some((u) => u.id === user.id)) {
            throw new BadRequestException('Already bookmarked this post');
        }
        post.bookmarkedBy.push(user);
        await this.postsRepository.save(post);
    }

    async unbookmark(postId: string, user: User): Promise<void> {
        const post = await this.findOne(postId);
        post.bookmarkedBy = post.bookmarkedBy.filter((u) => u.id !== user.id);
        await this.postsRepository.save(post);
    }

    async getBookmarkedPosts(user: User): Promise<Post[]> {
        // Use query builder to get bookmarked posts directly from join table
        const posts = await this.postsRepository
            .createQueryBuilder('post')
            .innerJoin('post_bookmarks', 'bookmark', 'bookmark.postsId = post.id')
            .where('bookmark.usersId = :userId', { userId: user.id })
            .leftJoinAndSelect('post.author', 'author')
            .leftJoinAndSelect('post.likedBy', 'likedBy')
            .leftJoinAndSelect('post.sharedBy', 'sharedBy')
            .leftJoinAndSelect('post.bookmarkedBy', 'bookmarkedBy')
            .leftJoinAndSelect('post.comments', 'comments')
            .leftJoinAndSelect('comments.author', 'commentAuthor')
            .orderBy('post.createdAt', 'DESC')
            .getMany();
        
        return posts;
    }

    async getExplore(): Promise<Post[]> {
        // Simple explore: sort by number of likes
        const posts = await this.postsRepository.find({
            relations: ['author', 'likedBy', 'sharedBy', 'bookmarkedBy', 'comments', 'comments.author'],
        });
        return posts.sort((a, b) => b.likedBy.length - a.likedBy.length);
    }

    async getTrends(): Promise<Hashtag[]> {
        return this.hashtagsRepository.find({
            order: { useCount: 'DESC' },
            take: 10,
        });
    }

    async remove(id: string, user: User): Promise<void> {
        const post = await this.findOne(id);
        if (post.author.id !== user.id) {
            throw new ForbiddenException('You can only delete your own posts');
        }

        // Decrement hashtag counts
        if (post.hashtags && post.hashtags.length > 0) {
            await Promise.all(
                post.hashtags.map(async (hashtag) => {
                    hashtag.useCount = Math.max(0, hashtag.useCount - 1);
                    return this.hashtagsRepository.save(hashtag);
                }),
            );
        }

        await this.postsRepository.remove(post);
    }
}
