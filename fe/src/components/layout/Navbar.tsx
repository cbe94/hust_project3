import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, Mail, User, LogOut, Heart, MessageCircle, UserPlus, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { notificationsApi, messagesApi, type Notification as ApiNotification } from '../../services/api';

const Navbar: React.FC = () => {
    const { logout, user } = useAuth();
    const location = useLocation();
    
    // Safely access store - handle case where StoreProvider might not be ready
    let notifications: ApiNotification[] = [];
    let markNotificationRead: ((id: string) => void) | null = null;
    
    try {
        const store = useStore();
        notifications = store.notifications || [];
        markNotificationRead = store.markNotificationRead;
    } catch (error) {
        // StoreProvider not ready yet - this should not happen in normal flow
        // but we handle it gracefully
        console.warn('StoreProvider not available in Navbar');
    }
    const navigate = useNavigate();
    const [showNotifications, setShowNotifications] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const unreadCount = notifications.filter(n => !n.read).length;

    // Fetch unread messages count
    useEffect(() => {
        const fetchUnreadCount = async () => {
            try {
                const data = await messagesApi.getUnreadCount();
                setUnreadMessagesCount(data.count);
            } catch (error) {
                console.error('Failed to fetch unread messages count:', error);
            }
        };
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000); // Refresh every 30 seconds
        return () => clearInterval(interval);
    }, []);

    // Get search query from URL if on explore page
    useEffect(() => {
        if (location.pathname === '/explore') {
            const params = new URLSearchParams(location.search);
            const q = params.get('q') || '';
            setSearchQuery(q);
        } else {
            setSearchQuery('');
        }
    }, [location]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
        } else {
            navigate('/explore');
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
        };

        if (showNotifications) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showNotifications]);

    const handleNotificationClick = async (notification: ApiNotification) => {
        await notificationsApi.markAsRead(notification.id);
        if (markNotificationRead) {
            markNotificationRead(notification.id);
        }
        setShowNotifications(false);
        
        if (notification.post) {
            // Navigate to post detail page
            navigate(`/post/${notification.post.id}`);
        } else if (notification.fromUser) {
            navigate(`/profile/${notification.fromUser.id}`);
        }
    };

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'like': return <Heart className="w-4 h-4 text-pink-500 fill-current" />;
            case 'comment': return <MessageCircle className="w-4 h-4 text-blue-500 fill-current" />;
            case 'follow': return <UserPlus className="w-4 h-4 text-purple-500 fill-current" />;
            default: return <Bell className="w-4 h-4 text-yellow-500 fill-current" />;
        }
    };

    const getNotificationText = (notification: ApiNotification): string => {
        switch (notification.type) {
            case 'like':
                return 'đã thích bài viết của bạn';
            case 'comment':
                return `đã bình luận: "${notification.comment?.content?.substring(0, 30) || ''}${notification.comment?.content && notification.comment.content.length > 30 ? '...' : ''}"`;
            case 'follow':
                return 'đã bắt đầu theo dõi bạn';
            case 'message':
                return 'đã gửi tin nhắn cho bạn';
            default:
                return 'đã tương tác với bạn';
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

    // Get recent notifications (last 10, newest first)
    const recentNotifications = [...notifications]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);

    return (
        <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-md border-b border-secondary">
            <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
                {/* Logo */}
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
                    <img 
                        src="/logo.png" 
                        alt="BKFace" 
                        className="w-10 h-10 rounded-full object-cover"
                    />
                    <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-blue-400">
                        BKFace
                    </span>
                </div>

                {/* Search Bar */}
                <div className="hidden md:flex flex-1 max-w-md mx-6">
                    <form onSubmit={handleSearchSubmit} className="relative w-full">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm kiếm người dùng hoặc nội dung bài viết..."
                            className="w-full bg-surface border border-secondary rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition-colors"
                        />
                    </form>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-4">
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            className="p-2 rounded-full hover:bg-secondary transition-colors text-muted hover:text-text relative"
                        >
                            <Bell className="w-5 h-5" />
                            {unreadCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-red-500 rounded-full border-2 border-background flex items-center justify-center text-white text-xs font-bold">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </button>

                        {/* Notifications Dropdown */}
                        {showNotifications && (
                            <div className="absolute right-0 top-12 w-96 bg-surface border border-secondary rounded-xl shadow-2xl z-50 max-h-[600px] flex flex-col">
                                <div className="flex items-center justify-between p-4 border-b border-secondary">
                                    <h3 className="font-bold text-lg text-text">Thông báo</h3>
                                    <button
                                        onClick={() => setShowNotifications(false)}
                                        className="p-1 hover:bg-secondary rounded-full transition-colors"
                                    >
                                        <X className="w-4 h-4 text-muted" />
                                    </button>
                                </div>
                                
                                <div className="overflow-y-auto flex-1">
                                    {recentNotifications.length === 0 ? (
                                        <div className="text-center py-8 text-muted text-sm">
                                            Chưa có thông báo nào
                                        </div>
                                    ) : (
                                        <div className="flex flex-col">
                                            {recentNotifications.map((notification) => {
                                                const fromUser = notification.fromUser;
                                                const avatar = fromUser.avatar || `https://ui-avatars.com/api/?name=${fromUser.fullName || fromUser.username}&background=random`;
                                                const name = fromUser.fullName || fromUser.username;

                                                return (
                                                    <div
                                                        key={notification.id}
                                                        onClick={() => handleNotificationClick(notification)}
                                                        className={`flex items-start gap-3 p-4 hover:bg-secondary/50 cursor-pointer transition-colors border-b border-secondary/50 ${
                                                            !notification.read ? 'bg-primary/5' : ''
                                                        }`}
                                                    >
                                                        <div className="relative flex-shrink-0">
                                                            <img
                                                                src={avatar}
                                                                alt={name}
                                                                className="w-10 h-10 rounded-full bg-secondary object-cover"
                                                            />
                                                            <div className="absolute -bottom-1 -right-1 bg-surface rounded-full p-0.5 shadow-sm">
                                                                {getNotificationIcon(notification.type)}
                                                            </div>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-text text-sm">
                                                                <span className="font-semibold">{name}</span>{' '}
                                                                <span className="text-text/80">{getNotificationText(notification)}</span>
                                                            </p>
                                                            {notification.post && (
                                                                <p className="text-xs text-muted mt-1 truncate">
                                                                    {notification.post.content.substring(0, 50)}
                                                                    {notification.post.content.length > 50 ? '...' : ''}
                                                                </p>
                                                            )}
                                                            <p className="text-xs text-muted mt-1">
                                                                {formatDate(notification.createdAt)}
                                                            </p>
                                                        </div>
                                                        {!notification.read && (
                                                            <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0 mt-2"></div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>

                                {recentNotifications.length > 0 && (
                                    <div className="p-3 border-t border-secondary">
                                        <button
                                            onClick={() => {
                                                setShowNotifications(false);
                                                navigate('/notifications');
                                            }}
                                            className="w-full text-center text-primary text-sm font-medium hover:underline"
                                        >
                                            Xem tất cả thông báo
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <button
                        onClick={() => navigate('/messages')}
                        className="p-2 rounded-full hover:bg-secondary transition-colors text-muted hover:text-text relative"
                    >
                        <Mail className="w-5 h-5" />
                        {unreadMessagesCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-primary rounded-full border-2 border-background flex items-center justify-center text-white text-xs font-bold">
                                {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                            </span>
                        )}
                    </button>
                    <div className="flex items-center gap-2">
                        <button className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-secondary hover:border-muted transition-colors">
                            {user?.avatar ? (
                                <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-5 h-5 text-muted" />
                            )}
                        </button>
                        <button
                            onClick={logout}
                            className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 text-muted hover:text-red-500 transition-colors"
                            title="Đăng xuất"
                        >
                            <LogOut className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
