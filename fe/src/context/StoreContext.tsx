import React, { createContext, useContext, useState, useEffect } from 'react';
import { postsApi, commentsApi, notificationsApi, socialApi, usersApi, type Post as ApiPost, type User as ApiUser, type Comment as ApiComment, type Notification as ApiNotification } from '../services/api';
import { useAuth } from './AuthContext';
import { initSocket, disconnectSocket, getSocket } from '../services/socket';

export type Post = ApiPost;
export type User = ApiUser;

export interface Comment {
    id: string;
    postId: string;
    author: ApiUser;
    content: string;
    created_at: string;
    createdAt?: string;
}

export interface Notification {
    id: string;
    type: 'like' | 'comment' | 'follow' | 'message';
    user: ApiUser;
    content?: string;
    read: boolean;
    created_at: string;
}

export interface Message {
    id: string;
    senderId: string;
    receiverId: string;
    content: string;
    timestamp: string;
}

interface StoreContextType {
    currentUser: ApiUser | null;
    posts: ApiPost[];
    users: ApiUser[];
    comments: Comment[];
    notifications: Notification[];
    messages: Message[];
    postsLoading: boolean;

    // Actions
    addPost: (content: string, imageFile?: File) => Promise<void>;
    editPost: (postId: string, content: string) => void;
    deletePost: (postId: string) => Promise<void>;
    likePost: (postId: string) => Promise<void>;
    unlikePost: (postId: string) => Promise<void>;
    sharePost: (postId: string) => Promise<void>;
    unsharePost: (postId: string) => Promise<void>;
    bookmarkPost: (postId: string) => Promise<void>;
    unbookmarkPost: (postId: string) => Promise<void>;

    addComment: (postId: string, content: string) => Promise<void>;
    deleteComment: (commentId: string) => Promise<void>;
    fetchComments: (postId: string) => Promise<void>;

    toggleFollow: (userId: string) => Promise<void>;
    blockUser: (userId: string) => Promise<void>;
    unblockUser: (userId: string) => Promise<void>;
    refreshFeed: () => Promise<void>;
    refreshCurrentUser: () => Promise<void>;

    sendMessage: (receiverId: string, content: string) => void;
    markNotificationRead: (id: string) => void;
    updateUser: (data: Partial<ApiUser>) => void;

    // Computed/Helpers
    getPostComments: (postId: string) => Comment[];
    getUserMessages: (otherUserId: string) => Message[];
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user: authUser, setUser: setAuthUser } = useAuth();
    const [posts, setPosts] = useState<ApiPost[]>([]);
    const [postsLoading, setPostsLoading] = useState(true);
    const [comments, setComments] = useState<Comment[]>([]);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [users, setUsers] = useState<ApiUser[]>([]);

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                setPostsLoading(true);
                // Use feed endpoint to get only posts from followed users + own posts
                const data = await postsApi.getFeed();
                setPosts(data);
                
                // Populate comments from posts into comments state
                const commentsFromPosts: Comment[] = [];
                data.forEach(post => {
                    if (post.comments && post.comments.length > 0) {
                        post.comments.forEach((c: any) => {
                            commentsFromPosts.push({
                                id: c.id,
                                postId: post.id,
                                author: c.author,
                                content: c.content,
                                created_at: c.createdAt || c.created_at || new Date().toISOString(),
                                createdAt: c.createdAt,
                            });
                        });
                    }
                });
                // Merge with existing comments, avoiding duplicates
                setComments(prev => {
                    const existingIds = new Set(prev.map(c => c.id));
                    const newComments = commentsFromPosts.filter(c => !existingIds.has(c.id));
                    return [...prev, ...newComments];
                });
            } catch (error) {
                console.error('Failed to fetch posts:', error);
            } finally {
                setPostsLoading(false);
            }
        };

        const fetchNotifications = async () => {
            try {
                const data = await notificationsApi.getAll();
                setNotifications(data);
            } catch (error) {
                console.error('Failed to fetch notifications:', error);
            }
        };

        if (authUser) {
            fetchPosts();
            fetchNotifications();

            // Initialize socket connection
            const token = localStorage.getItem('token');
            if (token) {
                const socket = initSocket(token);
                
                // Listen for real-time notifications
                socket.on('notification', (notification: ApiNotification) => {
                    setNotifications(prev => [notification, ...prev]);
                });

                return () => {
                    socket.off('notification');
                    disconnectSocket();
                };
            }
        }
    }, [authUser]);

    // Note: Comments are fetched on-demand when CommentSection is opened
    // This avoids unnecessary API calls

    const addPost = async (content: string, imageFile?: File) => {
        try {
            let imageUrl: string | undefined;
            if (imageFile) {
                const uploadRes = await postsApi.uploadImage(imageFile);
                imageUrl = uploadRes.url;
            }
            const newPost = await postsApi.create(content, imageUrl);
            setPosts([newPost, ...posts]);
        } catch (error) {
            console.error('Failed to add post:', error);
            throw error;
        }
    };

    const editPost = (postId: string, content: string) => {
        setPosts(posts.map(p => p.id === postId ? { ...p, content } : p));
    };

    const deletePost = async (postId: string) => {
        try {
            await postsApi.delete(postId);
            setPosts(posts.filter(p => p.id !== postId));
        } catch (error) {
            console.error('Failed to delete post:', error);
        }
    };

    const likePost = async (postId: string) => {
        if (!authUser) return;
        try {
            // Optimistically update UI first
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    const isLiked = p.likedBy?.some(u => (typeof u === 'string' ? u : u.id) === authUser.id);
                    if (!isLiked) {
                        return {
                            ...p,
                            likedBy: [...(p.likedBy || []), authUser]
                        };
                    }
                }
                return p;
            }));
            // Then call API
            await postsApi.like(postId);
        } catch (error) {
            console.error('Failed to like post:', error);
            // Revert on error - refetch posts
            await refreshFeed();
            throw error;
        }
    };

    const unlikePost = async (postId: string) => {
        if (!authUser) return;
        try {
            // Optimistically update UI first
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    return {
                        ...p,
                        likedBy: (p.likedBy || []).filter(u => {
                            const userId = typeof u === 'string' ? u : u.id;
                            return userId !== authUser.id;
                        })
                    };
                }
                return p;
            }));
            // Then call API
            await postsApi.unlike(postId);
        } catch (error) {
            console.error('Failed to unlike post:', error);
            // Revert on error - refetch posts
            await refreshFeed();
            throw error;
        }
    };

    const sharePost = async (postId: string) => {
        try {
            await postsApi.share(postId);
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    const isShared = p.sharedBy?.some(u => u.id === currentUser?.id);
                    if (!isShared && currentUser) {
                        return {
                            ...p,
                            sharedBy: [...(p.sharedBy || []), currentUser]
                        };
                    }
                }
                return p;
            }));
        } catch (error) {
            console.error('Failed to share post:', error);
            throw error;
        }
    };

    const unsharePost = async (postId: string) => {
        try {
            await postsApi.unshare(postId);
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    return {
                        ...p,
                        sharedBy: (p.sharedBy || []).filter(u => u.id !== currentUser?.id)
                    };
                }
                return p;
            }));
        } catch (error) {
            console.error('Failed to unshare post:', error);
            throw error;
        }
    };

    const bookmarkPost = async (postId: string) => {
        if (!authUser) return;
        try {
            // Optimistically update UI first
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    const isBookmarked = p.bookmarkedBy?.some(u => {
                        const userId = typeof u === 'string' ? u : u.id;
                        return userId === authUser.id;
                    });
                    if (!isBookmarked) {
                        return {
                            ...p,
                            bookmarkedBy: [...(p.bookmarkedBy || []), authUser]
                        };
                    }
                }
                return p;
            }));
            // Then call API
            await postsApi.bookmark(postId);
        } catch (error) {
            console.error('Failed to bookmark post:', error);
            // Revert on error - refetch posts
            await refreshFeed();
            throw error;
        }
    };

    const unbookmarkPost = async (postId: string) => {
        if (!authUser) return;
        try {
            // Optimistically update UI first
            setPosts(posts.map(p => {
                if (p.id === postId) {
                    return {
                        ...p,
                        bookmarkedBy: (p.bookmarkedBy || []).filter(u => {
                            const userId = typeof u === 'string' ? u : u.id;
                            return userId !== authUser.id;
                        })
                    };
                }
                return p;
            }));
            // Then call API
            await postsApi.unbookmark(postId);
        } catch (error) {
            console.error('Failed to unbookmark post:', error);
            // Revert on error - refetch posts
            await refreshFeed();
            throw error;
        }
    };

    const addComment = async (postId: string, content: string) => {
        try {
            const newComment = await commentsApi.create(postId, content);
            const formattedComment: Comment = {
                id: newComment.id,
                postId: newComment.post.id,
                author: newComment.author,
                content: newComment.content,
                created_at: newComment.createdAt || new Date().toISOString(),
                createdAt: newComment.createdAt,
            };
            setComments([...comments, formattedComment]);
        } catch (error) {
            console.error('Failed to add comment:', error);
            throw error;
        }
    };

    const deleteComment = async (commentId: string) => {
        try {
            await commentsApi.delete(commentId);
            setComments(comments.filter(c => c.id !== commentId));
        } catch (error) {
            console.error('Failed to delete comment:', error);
            throw error;
        }
    };

    const fetchComments = async (postId: string) => {
        try {
            const postComments = await commentsApi.getByPost(postId);
            const formattedComments = postComments.map((c: ApiComment) => ({
                id: c.id,
                postId: c.post.id,
                author: c.author,
                content: c.content,
                created_at: c.createdAt || c.created_at || new Date().toISOString(),
                createdAt: c.createdAt,
            }));
            // Update comments, removing old ones for this post and adding new ones
            setComments(prev => [
                ...prev.filter(c => c.postId !== postId),
                ...formattedComments
            ]);
        } catch (error) {
            console.error('Failed to fetch comments:', error);
            throw error;
        }
    };

    const refreshFeed = async () => {
        if (!authUser) return;
        try {
            setPostsLoading(true);
            const data = await postsApi.getFeed();
            setPosts(data);
        } catch (error) {
            console.error('Failed to refresh feed:', error);
        } finally {
            setPostsLoading(false);
        }
    };

    const toggleFollow = async (userId: string) => {
        if (!authUser) return;
        try {
            const isFollowing = authUser.following?.some((u: any) => (typeof u === 'string' ? u : u.id) === userId);
            if (isFollowing) {
                await socialApi.unfollow(userId);
            } else {
                await socialApi.follow(userId);
            }
            // Refresh current user to update following list
            await refreshCurrentUser();
            // Refresh feed to show/hide posts
            await refreshFeed();
        } catch (error) {
            console.error('Failed to toggle follow:', error);
            throw error;
        }
    };

    const blockUser = async (userId: string) => {
        if (!authUser) return;
        try {
            await socialApi.block(userId);
            // Refresh current user to update blockedUsers list
            await refreshCurrentUser();
            // Refresh feed to remove blocked user's posts
            await refreshFeed();
        } catch (error) {
            console.error('Failed to block user:', error);
            throw error;
        }
    };

    const unblockUser = async (userId: string) => {
        if (!authUser) return;
        try {
            await socialApi.unblock(userId);
            // Refresh current user to update blockedUsers list
            await refreshCurrentUser();
        } catch (error) {
            console.error('Failed to unblock user:', error);
            throw error;
        }
    };

    const refreshCurrentUser = async () => {
        if (!authUser) return;
        try {
            const updatedUser = await usersApi.getById(authUser.id);
            // Update auth context
            setAuthUser(updatedUser);
        } catch (error) {
            console.error('Failed to refresh current user:', error);
        }
    };

    const sendMessage = (_receiverId: string, _content: string) => {
        // To be implemented with backend
    };

    const markNotificationRead = (id: string) => {
        setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const updateUser = (_data: Partial<ApiUser>) => {
        // This should probably call an API in the future
    };

    const getPostComments = (postId: string) => comments.filter(c => c.postId === postId);

    const getUserMessages = (otherUserId: string) => {
        if (!authUser) return [];
        return messages.filter(m =>
            (m.senderId === authUser.id && m.receiverId === otherUserId) ||
            (m.senderId === otherUserId && m.receiverId === authUser.id)
        ).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    };

    return (
        <StoreContext.Provider value={{
            currentUser: authUser,
            posts,
            users,
            comments,
            notifications,
            messages,
            postsLoading,
            addPost,
            editPost,
            deletePost,
            likePost,
            unlikePost,
            sharePost,
            unsharePost,
            bookmarkPost,
            unbookmarkPost,
            addComment,
            deleteComment,
            fetchComments,
            toggleFollow,
            blockUser,
            unblockUser,
            refreshFeed,
            refreshCurrentUser,
            sendMessage,
            markNotificationRead,
            updateUser,
            getPostComments,
            getUserMessages
        }}>
            {children}
        </StoreContext.Provider>
    );
};

export const useStore = () => {
    const context = useContext(StoreContext);
    if (!context) throw new Error('useStore must be used within StoreProvider');
    return context;
};

