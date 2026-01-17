import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('messages')
export class Message {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => User, { eager: true })
    sender: User;

    @ManyToOne(() => User, { eager: true })
    receiver: User;

    @Column('text')
    content: string;

    @Column({ default: false })
    read: boolean;

    @Column({ type: 'timestamp', nullable: true })
    readAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}

