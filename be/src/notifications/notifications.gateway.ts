import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    ConnectedSocket,
    MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NotificationsService } from './notifications.service';
import { UsersService } from '../users/users.service';

@WebSocketGateway({
    cors: {
        origin: true,
        credentials: true,
    },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private userSockets = new Map<string, string>(); // userId -> socketId

    constructor(
        private notificationsService: NotificationsService,
        private jwtService: JwtService,
        private usersService: UsersService,
    ) { }

    async handleConnection(client: Socket) {
        try {
            const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
            if (!token) {
                client.disconnect();
                return;
            }

            const payload = this.jwtService.verify(token);
            const user = await this.usersService.findOne(payload.sub);
            if (!user) {
                client.disconnect();
                return;
            }

            client.data.userId = user.id;
            this.userSockets.set(user.id, client.id);
            console.log(`User ${user.id} connected with socket ${client.id}`);
        } catch (error) {
            console.error('Socket connection error:', error);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        if (client.data.userId) {
            this.userSockets.delete(client.data.userId);
            console.log(`User ${client.data.userId} disconnected`);
        }
    }

    async sendNotificationToUser(userId: string, notification: any) {
        const socketId = this.userSockets.get(userId);
        if (socketId) {
            this.server.to(socketId).emit('notification', notification);
        }
    }

    @SubscribeMessage('join')
    handleJoin(@ConnectedSocket() client: Socket) {
        if (client.data.userId) {
            client.join(`user:${client.data.userId}`);
            return { success: true };
        }
        return { success: false };
    }
}

