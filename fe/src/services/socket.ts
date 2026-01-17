import { io, Socket } from 'socket.io-client';
import { API_URL } from './api';

let socket: Socket | null = null;
let messagesSocket: Socket | null = null;

export const initSocket = (token: string): Socket => {
    if (socket?.connected) {
        return socket;
    }

    socket = io(API_URL, {
        auth: {
            token,
        },
        transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
        console.log('Socket connected');
        socket?.emit('join');
    });

    socket.on('disconnect', () => {
        console.log('Socket disconnected');
    });

    socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
    });

    // Also initialize messages socket
    initMessagesSocket(token);

    return socket;
};

export const initMessagesSocket = (token: string): Socket => {
    if (messagesSocket?.connected) {
        return messagesSocket;
    }

    messagesSocket = io(`${API_URL}/messages`, {
        auth: {
            token,
        },
        transports: ['websocket', 'polling'],
    });

    messagesSocket.on('connect', () => {
        console.log('Messages socket connected');
    });

    messagesSocket.on('disconnect', () => {
        console.log('Messages socket disconnected');
    });

    messagesSocket.on('connect_error', (error) => {
        console.error('Messages socket connection error:', error);
    });

    return messagesSocket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
    if (messagesSocket) {
        messagesSocket.disconnect();
        messagesSocket = null;
    }
};

export const getSocket = (): Socket | null => {
    return socket;
};

export const getMessagesSocket = (): Socket | null => {
    return messagesSocket;
};

