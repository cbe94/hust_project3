import axios from 'axios';

export const API_URL = 'http://localhost:3001';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Add token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export interface RegisterData {
    email: string;
    username: string;
    password: string;
    fullName?: string;
}

export interface LoginData {
    emailOrUsername: string;
    password: string;
}

export interface User {
    id: string;
    email: string;
    username: string;
    fullName?: string;
    avatar?: string;
    coverImage?: string;
    bio?: string;
    following?: User[];
    followers?: User[];
    blockedUsers?: User[];
    location?: string;
    website?: string;
    createdAt: string;
    updatedAt: string;
}

export interface AuthResponse {
    user: User;
    token: string;
}

export interface Post {
    id: string;
    content: string;
    imageUrl?: string;
    author: User;
    likedBy?: User[];
    sharedBy?: User[];
    bookmarkedBy?: User[];
    comments?: Comment[];
    createdAt: string;
    updatedAt: string;
}

export interface Comment {
    id: string;
    content: string;
    author: User;
    post: { id: string };
    createdAt: string;
    updatedAt: string;
}

export const authApi = {
    register: async (data: RegisterData): Promise<AuthResponse> => {
        const response = await api.post('/auth/register', data);
        return response.data;
    },

    login: async (data: LoginData): Promise<AuthResponse> => {
        const response = await api.post('/auth/login', data);
        return response.data;
    },

    getProfile: async (): Promise<User> => {
        const response = await api.get('/auth/profile');
        return response.data;
    },
};

export const usersApi = {
    getById: async (id: string): Promise<User> => {
        const response = await api.get(`/users/${id}`);
        return response.data;
    },
    update: async (id: string, data: Partial<User>): Promise<User> => {
        const response = await api.put(`/users/${id}`, data);
        return response.data;
    },
};

export const postsApi = {
    getAll: async (): Promise<Post[]> => {
        const response = await api.get('/posts');
        return response.data;
    },

    getFeed: async (): Promise<Post[]> => {
        const response = await api.get('/posts/feed');
        return response.data;
    },

    getById: async (id: string): Promise<Post> => {
        const response = await api.get(`/posts/${id}`);
        return response.data;
    },

    create: async (content: string, imageUrl?: string): Promise<Post> => {
        const response = await api.post('/posts', { content, imageUrl });
        return response.data;
    },

    uploadImage: async (file: File): Promise<{ url: string }> => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post('/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/posts/${id}`);
    },

    like: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/like`);
    },

    unlike: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/unlike`);
    },

    share: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/share`);
    },

    unshare: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/unshare`);
    },
    bookmark: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/bookmark`);
    },
    unbookmark: async (id: string): Promise<void> => {
        await api.post(`/posts/${id}/unbookmark`);
    },
    getBookmarks: async (): Promise<Post[]> => {
        const response = await api.get('/posts/bookmarks');
        return response.data;
    },
};

export const commentsApi = {
    create: async (postId: string, content: string): Promise<Comment> => {
        const response = await api.post('/comments', { postId, content });
        return response.data;
    },

    getByPost: async (postId: string): Promise<Comment[]> => {
        const response = await api.get(`/comments/post/${postId}`);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/comments/${id}`);
    },
};

export interface SearchResult {
    users: User[];
    posts: Post[];
}

export const searchApi = {
    search: async (query: string): Promise<SearchResult> => {
        const response = await api.get('/search', { params: { q: query } });
        return response.data;
    },
};

export const socialApi = {
    follow: async (userId: string): Promise<void> => {
        await api.post(`/social/follow/${userId}`);
    },

    unfollow: async (userId: string): Promise<void> => {
        await api.post(`/social/unfollow/${userId}`);
    },

    block: async (userId: string): Promise<void> => {
        await api.post(`/social/block/${userId}`);
    },

    unblock: async (userId: string): Promise<void> => {
        await api.post(`/social/unblock/${userId}`);
    },

    getWhoToFollow: async (): Promise<User[]> => {
        const response = await api.get('/social/who-to-follow');
        return response.data;
    },
};

export interface Notification {
    id: string;
    type: 'like' | 'comment' | 'follow' | 'message';
    fromUser: User;
    toUser?: User;
    post?: {
        id: string;
        content: string;
    };
    comment?: {
        id: string;
        content: string;
    };
    read: boolean;
    createdAt: string;
}

export const notificationsApi = {
    getAll: async (): Promise<Notification[]> => {
        const response = await api.get('/notifications');
        return response.data;
    },

    getUnreadCount: async (): Promise<{ count: number }> => {
        const response = await api.get('/notifications/unread-count');
        return response.data;
    },

    markAsRead: async (id: string): Promise<void> => {
        await api.patch(`/notifications/${id}/read`);
    },

    markAllAsRead: async (): Promise<void> => {
        await api.patch('/notifications/read-all');
    },
};

export interface Message {
    id: string;
    content: string;
    sender: User;
    receiver: User;
    read: boolean;
    readAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface Conversation {
    user: User;
    lastMessage: Message;
    unreadCount: number;
}

export const messagesApi = {
    create: async (receiverId: string, content: string): Promise<Message> => {
        const response = await api.post('/messages', { receiverId, content });
        return response.data;
    },

    getConversations: async (): Promise<Conversation[]> => {
        const response = await api.get('/messages/conversations');
        return response.data;
    },

    getMessages: async (userId: string): Promise<Message[]> => {
        const response = await api.get(`/messages/conversations/${userId}`);
        return response.data;
    },

    markAsRead: async (messageId: string): Promise<void> => {
        await api.put(`/messages/${messageId}/read`);
    },

    markConversationAsRead: async (userId: string): Promise<void> => {
        await api.put(`/messages/conversations/${userId}/read`);
    },

    getUnreadCount: async (): Promise<{ count: number }> => {
        const response = await api.get('/messages/unread-count');
        return response.data;
    },
};

export default api;
