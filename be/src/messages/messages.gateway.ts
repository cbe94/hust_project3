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
import { JwtService } from '@nestjs/jwt';
import { MessagesService } from './messages.service';
import { UsersService } from '../users/users.service';
import { CreateMessageDto } from './dto/create-message.dto';

@WebSocketGateway({
    cors: {
        origin: true,
        credentials: true,
    },
    namespace: '/messages',
})
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private userSockets = new Map<string, string>(); // userId -> socketId

    constructor(
        private messagesService: MessagesService,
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
            client.join(`user:${user.id}`);
            console.log(`User ${user.id} connected to messages gateway with socket ${client.id}`);
        } catch (error) {
            console.error('Messages socket connection error:', error);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        if (client.data.userId) {
            this.userSockets.delete(client.data.userId);
            console.log(`User ${client.data.userId} disconnected from messages gateway`);
        }
    }

    @SubscribeMessage('send-message')
    async handleSendMessage(
        @ConnectedSocket() client: Socket,
        @MessageBody() createMessageDto: CreateMessageDto,
    ) {
        try {
            const senderId = client.data.userId;
            if (!senderId) {
                return { success: false, error: 'Unauthorized' };
            }

            const message = await this.messagesService.createMessage(senderId, createMessageDto);

            // Emit to receiver
            const receiverSocketId = this.userSockets.get(createMessageDto.receiverId);
            if (receiverSocketId) {
                this.server.to(receiverSocketId).emit('new-message', message);
            }

            // Also emit to sender for confirmation
            client.emit('message-sent', message);

            return { success: true, message };
        } catch (error) {
            console.error('Error sending message:', error);
            return { success: false, error: error.message };
        }
    }

    @SubscribeMessage('join-conversation')
    handleJoinConversation(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { userId: string },
    ) {
        if (client.data.userId) {
            client.join(`conversation:${client.data.userId}:${data.userId}`);
            return { success: true };
        }
        return { success: false };
    }

    @SubscribeMessage('leave-conversation')
    handleLeaveConversation(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { userId: string },
    ) {
        if (client.data.userId) {
            client.leave(`conversation:${client.data.userId}:${data.userId}`);
            return { success: true };
        }
        return { success: false };
    }

    async sendMessageToUser(userId: string, message: any) {
        const socketId = this.userSockets.get(userId);
        if (socketId) {
            this.server.to(socketId).emit('new-message', message);
        }
    }
}

