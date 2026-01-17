import React, { useState, useEffect } from 'react';
import { Heart, MessageCircle, UserPlus, Star, Loader2, CheckCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { notificationsApi, type Notification as ApiNotification } from '../services/api';
import { useNavigate } from 'react-router-dom';

const NotificationsPage: React.FC = () => {
    const { currentUser } = useStore();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<ApiNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [markingAll, setMarkingAll] = useState(false);

    useEffect(() => {
        fetchNotifications();
    }, []);

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            const data = await notificationsApi.getAll();
            setNotifications(data);
        } catch (error) {
            console.error('Failed to fetch notifications:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleMarkAsRead = async (id: string) => {
        try {
            await notificationsApi.markAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        } catch (error) {
            console.error('Failed to mark as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            setMarkingAll(true);
            await notificationsApi.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        } finally {
            setMarkingAll(false);
        }
    };

    const getNotificationContent = (notification: ApiNotification): string => {
        switch (notification.type) {
            case 'like':
                return 'đã thích bài viết của bạn';
            case 'comment':
                return `đã bình luận: "${notification.comment?.content || ''}"`;
            case 'follow':
                return 'đã bắt đầu theo dõi bạn';
            case 'message':
                return 'đã gửi tin nhắn cho bạn';
            default:
                return 'đã tương tác với bạn';
        }
    };

    const handleNotificationClick = async (notification: ApiNotification) => {
        handleMarkAsRead(notification.id);
        if (notification.post) {
            // Navigate to post detail page
            navigate(`/post/${notification.post.id}`);
        } else if (notification.fromUser) {
            navigate(`/profile/${notification.fromUser.id}`);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'like': return <Heart className="w-5 h-5 text-pink-500 fill-current" />;
            case 'comment': return <MessageCircle className="w-5 h-5 text-blue-500 fill-current" />;
            case 'follow': return <UserPlus className="w-5 h-5 text-purple-500 fill-current" />;
            default: return <Star className="w-5 h-5 text-yellow-500 fill-current" />;
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days} ngày trước`;
        if (hours > 0) return `${hours} giờ trước`;
        if (minutes > 0) return `${minutes} phút trước`;
        return 'Vừa xong';
    };

    const unreadCount = notifications.filter(n => !n.read).length;

    return (
        <div className="pb-20">
            <div className="flex items-center justify-between mb-6 px-2">
                <h2 className="text-xl font-bold text-text">Thông báo</h2>
                {unreadCount > 0 && (
                    <button
                        onClick={handleMarkAllAsRead}
                        disabled={markingAll}
                        className="flex items-center gap-2 text-sm text-primary hover:underline disabled:opacity-50"
                    >
                        {markingAll ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <CheckCheck className="w-4 h-4" />
                        )}
                        Đánh dấu tất cả đã đọc
                    </button>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                </div>
            ) : notifications.length === 0 ? (
                <div className="text-center py-10 text-muted">
                    Chưa có thông báo nào
                </div>
            ) : (
                <div className="flex flex-col gap-1">
                    {notifications.map((notification) => {
                        const fromUser = notification.fromUser;
                        const avatar = fromUser.avatar || `https://ui-avatars.com/api/?name=${fromUser.fullName || fromUser.username}&background=random`;
                        const name = fromUser.fullName || fromUser.username;

                        return (
                            <div
                                key={notification.id}
                                onClick={() => handleNotificationClick(notification)}
                                className={`flex items-center gap-4 p-4 rounded-xl transition-colors hover:bg-surface border-b border-secondary/20 cursor-pointer ${
                                    !notification.read ? 'bg-primary/5' : ''
                                }`}
                            >
                                <div className="relative">
                                    <img
                                        src={avatar}
                                        alt={name}
                                        className="w-10 h-10 rounded-full bg-secondary object-cover"
                                    />
                                    <div className="absolute -bottom-1 -right-1 bg-surface rounded-full p-0.5 shadow-sm">
                                        {getIcon(notification.type)}
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <p className="text-text text-sm">
                                        <span
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                navigate(`/profile/${fromUser.id}`);
                                            }}
                                            className="font-semibold hover:underline cursor-pointer"
                                        >
                                            {name}
                                        </span>{' '}
                                        <span className="text-text/80">{getNotificationContent(notification)}</span>
                                    </p>
                                    {notification.post && (
                                        <p className="text-xs text-muted mt-1 truncate">
                                            {notification.post.content}
                                        </p>
                                    )}
                                </div>
                                <div className="text-xs text-muted w-16 text-right">
                                    {formatDate(notification.createdAt)}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default NotificationsPage;
