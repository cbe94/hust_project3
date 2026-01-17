import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, In } from 'typeorm';
import { User } from '../users/user.entity';

@Injectable()
export class SocialService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    async follow(userId: string, currentUser: User): Promise<void> {
        if (userId === currentUser.id) {
            throw new BadRequestException('You cannot follow yourself');
        }

        const userToFollow = await this.usersRepository.findOne({
            where: { id: userId },
            relations: ['followers'],
        });

        if (!userToFollow) {
            throw new NotFoundException('User not found');
        }

        const me = await this.usersRepository.findOne({
            where: { id: currentUser.id },
            relations: ['following'],
        });

        if (!me) {
            throw new NotFoundException('Current user not found');
        }

        if (me.following.some(u => u.id === userId)) {
            throw new BadRequestException('Already following this user');
        }

        me.following.push(userToFollow);
        await this.usersRepository.save(me);
    }

    async unfollow(userId: string, currentUser: User): Promise<void> {
        const me = await this.usersRepository.findOne({
            where: { id: currentUser.id },
            relations: ['following'],
        });

        if (!me) {
            throw new NotFoundException('Current user not found');
        }

        me.following = me.following.filter(u => u.id !== userId);
        await this.usersRepository.save(me);
    }

    async block(userId: string, currentUser: User): Promise<void> {
        if (userId === currentUser.id) {
            throw new BadRequestException('You cannot block yourself');
        }

        const userToBlock = await this.usersRepository.findOne({ where: { id: userId } });
        if (!userToBlock) {
            throw new NotFoundException('User not found');
        }

        const me = await this.usersRepository.findOne({
            where: { id: currentUser.id },
            relations: ['blockedUsers', 'following'],
        });

        if (!me) {
            throw new NotFoundException('Current user not found');
        }

        if (me.blockedUsers.some(u => u.id === userId)) {
            throw new BadRequestException('User already blocked');
        }

        // Also unfollow if blocking
        me.following = me.following.filter(u => u.id !== userId);
        me.blockedUsers.push(userToBlock);
        await this.usersRepository.save(me);
    }

    async unblock(userId: string, currentUser: User): Promise<void> {
        const me = await this.usersRepository.findOne({
            where: { id: currentUser.id },
            relations: ['blockedUsers'],
        });

        if (!me) {
            throw new NotFoundException('Current user not found');
        }

        me.blockedUsers = me.blockedUsers.filter(u => u.id !== userId);
        await this.usersRepository.save(me);
    }

    async getWhoToFollow(currentUser: User): Promise<User[]> {
        const me = await this.usersRepository.findOne({
            where: { id: currentUser.id },
            relations: ['following', 'blockedUsers'],
        });

        if (!me) {
            throw new NotFoundException('Current user not found');
        }

        const excludedIds = [
            currentUser.id,
            ...me.following.map(u => u.id),
            ...me.blockedUsers.map(u => u.id),
        ];

        return this.usersRepository.find({
            where: { id: Not(In(excludedIds)) },
            take: 5,
        });
    }
}
