export interface User {
    id: string;
    name: string;
    handle: string;
    avatar_url: string;
    bio?: string;
    following: string[];
    followers: string[];
}

export interface Post {
    id: string;
    author: User;
    content: string;
    image_url?: string;
    created_at: string;
    likes: number;
    comments: number;
    shares: number;
    isLiked?: boolean;
}

export const CURRENT_USER: User = {
    id: 'u1',
    name: 'Demo User',
    handle: '@demouser',
    avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    bio: 'Frontend Developer | React Enthusiast',
    following: ['u2'],
    followers: ['u3', 'u4']
};

export const MOCK_POSTS: Post[] = [
    {
        id: 'p1',
        author: {
            id: 'u2',
            name: 'Jane Cooper',
            handle: '@janecooper',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane',
            following: [],
            followers: ['u1']
        },
        content: 'Just deployed my first application using clean architecture! 🚀 The performance difference is night and day. #coding #webdev',
        likes: 124,
        comments: 12,
        shares: 5,
        created_at: '2 hours ago',
        isLiked: true,
    },
    {
        id: 'p2',
        author: {
            id: 'u3',
            name: 'Wanderlust',
            handle: '@travel_mike',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike',
            following: ['u1'],
            followers: []
        },
        content: 'Sunset in Kyoto. The colors are absolutely unreal today. 🌇🇯🇵',
        image_url: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop&q=60',
        created_at: '5 hours ago',
        likes: 856,
        comments: 45,
        shares: 89,
    },
    {
        id: 'p3',
        author: {
            id: 'u4',
            name: 'Tech Insider',
            handle: '@tech_daily',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Tech',
            following: ['u1'],
            followers: []
        },
        content: 'The new AI tools announced today are going to change how we design interfaces forever. What do you think about generative UI?',
        created_at: '1 day ago',
        likes: 2100,
        comments: 340,
        shares: 512,
    }
];
