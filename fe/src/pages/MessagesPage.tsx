import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { messagesApi, usersApi, type Message, type Conversation, type User } from '../services/api';
import { initSocket, getMessagesSocket } from '../services/socket';
import { Send, Phone, Video, Info, Loader2, Home, ArrowLeft } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

const MessagesPage: React.FC = () => {
    const { user: currentUser } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const userIdParam = searchParams.get('userId');
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageInput, setMessageInput] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initialize socket connection
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            initSocket(token);
            
            // Connect to messages namespace
            const messagesSocket = getMessagesSocket();
            if (messagesSocket) {
                // Listen for new messages
                messagesSocket.on('new-message', (message: Message) => {
                    setMessages(prev => {
                        // Avoid duplicates
                        if (prev.some(m => m.id === message.id)) {
                            return prev;
                        }
                        return [...prev, message];
                    });

                    // Update conversations if this message is from/to current user
                    if (message.sender.id === currentUser?.id || message.receiver.id === currentUser?.id) {
                        refreshConversations();
                    }
                });
            }

            return () => {
                if (messagesSocket) {
                    messagesSocket.off('new-message');
                }
            };
        }
    }, [currentUser]);

    // Fetch conversations
    const refreshConversations = async () => {
        try {
            const data = await messagesApi.getConversations();
            setConversations(data);
            return data;
        } catch (error) {
            console.error('Failed to fetch conversations:', error);
            return [];
        }
    };

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            const data = await refreshConversations();
            
            // If userIdParam is provided, try to find or create conversation
            if (userIdParam && currentUser && userIdParam !== currentUser.id) {
                // Check if conversation already exists
                const existingConversation = data.find(c => c.user.id === userIdParam);
                if (existingConversation) {
                    setSelectedConversation(existingConversation);
                } else {
                    // Create a temporary conversation object
                    try {
                        const user = await usersApi.getById(userIdParam);
                        const tempConversation: Conversation = {
                            user,
                            lastMessage: {
                                id: '',
                                content: '',
                                sender: currentUser,
                                receiver: user,
                                read: true,
                                readAt: null,
                                createdAt: new Date().toISOString(),
                                updatedAt: new Date().toISOString(),
                            },
                            unreadCount: 0,
                        };
                        setSelectedConversation(tempConversation);
                    } catch (error) {
                        console.error('Failed to fetch user:', error);
                    }
                }
                
                // Remove userId from URL after processing
                navigate('/messages', { replace: true });
            }
            
            setLoading(false);
        };
        fetchData();
    }, [userIdParam, currentUser, navigate]);

    // Fetch messages when conversation is selected
    useEffect(() => {
        if (selectedConversation) {
            const fetchMessages = async () => {
                try {
                    const data = await messagesApi.getMessages(selectedConversation.user.id);
                    setMessages(data);
                    
                    // Mark conversation as read
                    await messagesApi.markConversationAsRead(selectedConversation.user.id);
                    
                    // Join conversation room for real-time updates
                    const messagesSocket = getMessagesSocket();
                    if (messagesSocket) {
                        messagesSocket.emit('join-conversation', { userId: selectedConversation.user.id });
                    }
                } catch (error) {
                    console.error('Failed to fetch messages:', error);
                }
            };
            fetchMessages();

            return () => {
                const messagesSocket = getMessagesSocket();
                if (messagesSocket && selectedConversation) {
                    messagesSocket.emit('leave-conversation', { userId: selectedConversation.user.id });
                }
            };
        } else {
            setMessages([]);
        }
    }, [selectedConversation]);

    // Scroll to bottom when messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!messageInput.trim() || !selectedConversation || sending) return;

        const content = messageInput.trim();
        setMessageInput('');
        setSending(true);

        try {
            // Optimistic update
            const tempMessage: Message = {
                id: `temp-${Date.now()}`,
                content,
                sender: currentUser!,
                receiver: selectedConversation.user,
                read: false,
                readAt: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            setMessages(prev => [...prev, tempMessage]);

            // Send via socket
            const messagesSocket = getMessagesSocket();
            if (messagesSocket && messagesSocket.connected) {
                // Listen for confirmation before emitting
                const handleMessageSent = (message: Message) => {
                    setMessages(prev => prev.filter(m => m.id !== tempMessage.id).concat([message]));
                    messagesSocket?.off('message-sent', handleMessageSent);
                };
                messagesSocket.once('message-sent', handleMessageSent);
                
                messagesSocket.emit('send-message', {
                    receiverId: selectedConversation.user.id,
                    content,
                });
            } else {
                // Fallback to API
                const message = await messagesApi.create(selectedConversation.user.id, content);
                setMessages(prev => prev.filter(m => m.id !== tempMessage.id).concat([message]));
            }

            // Refresh conversations to update last message
            await refreshConversations();
            
            // Focus lại input sau khi gửi thành công
            setTimeout(() => {
                inputRef.current?.focus();
            }, 0);
        } catch (error) {
            console.error('Failed to send message:', error);
            // Remove optimistic message on error
            setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
            setMessageInput(content); // Restore input
            // Focus lại input khi có lỗi
            setTimeout(() => {
                inputRef.current?.focus();
            }, 0);
        } finally {
            setSending(false);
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

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="h-[calc(100vh-5rem)] bg-surface rounded-2xl border border-secondary flex overflow-hidden shadow-sm max-w-[1600px] mx-auto">
            {/* Conversations List */}
            <div className={`w-full md:w-72 lg:w-80 border-r border-secondary flex flex-col ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
                <div className="p-3 border-b border-secondary flex items-center gap-3">
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 hover:bg-secondary rounded-full transition-colors text-muted hover:text-text"
                        title="Về trang chủ"
                    >
                        <Home className="w-5 h-5" />
                    </button>
                    <h2 className="font-bold text-xl text-text">Tin nhắn</h2>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex justify-center items-center py-10">
                            <Loader2 className="w-6 h-6 text-muted animate-spin" />
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="text-center py-10 text-muted text-sm">
                            Chưa có cuộc trò chuyện nào
                        </div>
                    ) : (
                        conversations.map((conversation) => {
                            const partner = conversation.user;
                            const avatar = partner.avatar || `https://ui-avatars.com/api/?name=${partner.fullName || partner.username}&background=random`;
                            const name = partner.fullName || partner.username;

                            return (
                                <div
                                    key={partner.id}
                                    onClick={() => setSelectedConversation(conversation)}
                                    className={`flex items-center gap-3 p-3 hover:bg-secondary/50 cursor-pointer transition-all border-b border-secondary/10 ${
                                        selectedConversation?.user.id === partner.id ? 'bg-secondary border-l-4 border-l-primary' : ''
                                    }`}
                                >
                                    <div className="relative flex-shrink-0">
                                        <img
                                            src={avatar}
                                            alt={name}
                                            className="w-10 h-10 rounded-full bg-secondary object-cover shadow-sm"
                                        />
                                        {conversation.unreadCount > 0 && (
                                            <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-background flex items-center justify-center text-white text-[10px] font-bold">
                                                {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-text text-sm truncate">{name}</h4>
                                        <p className="text-xs text-muted truncate">
                                            {conversation.lastMessage.content.substring(0, 30)}
                                            {conversation.lastMessage.content.length > 30 ? '...' : ''}
                                        </p>
                                        <p className="text-[10px] text-muted mt-0.5">
                                            {formatDate(conversation.lastMessage.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Chat Window */}
            <div className={`flex-1 flex flex-col bg-background/30 ${!selectedConversation ? 'hidden md:flex' : 'flex'}`}>
                {selectedConversation ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-2 sm:p-3 border-b border-secondary flex items-center justify-between bg-surface/95 backdrop-blur z-10 shadow-sm">
                            <div className="flex items-center gap-2 sm:gap-3">
                                <button
                                    onClick={() => setSelectedConversation(null)}
                                    className="md:hidden text-text hover:bg-secondary p-1.5 rounded-full transition-colors"
                                >
                                    ←
                                </button>
                                <img
                                    src={selectedConversation.user.avatar || `https://ui-avatars.com/api/?name=${selectedConversation.user.fullName || selectedConversation.user.username}&background=random`}
                                    alt={selectedConversation.user.fullName || selectedConversation.user.username}
                                    className="w-10 h-10 rounded-full bg-secondary object-cover shadow-sm cursor-pointer"
                                    onClick={() => navigate(`/profile/${selectedConversation.user.id}`)}
                                />
                                <div>
                                    <h3 className="font-bold text-base text-text leading-tight">
                                        {selectedConversation.user.fullName || selectedConversation.user.username}
                                    </h3>
                                    <p className="text-[10px] text-muted">@{selectedConversation.user.username}</p>
                                </div>
                            </div>
                            <div className="flex gap-1 text-primary">
                                <button className="p-1.5 hover:bg-primary/10 rounded-full transition-colors">
                                    <Phone className="w-5 h-5" />
                                </button>
                                <button className="p-1.5 hover:bg-primary/10 rounded-full transition-colors">
                                    <Video className="w-5 h-5" />
                                </button>
                                <button className="p-1.5 hover:bg-primary/10 rounded-full transition-colors">
                                    <Info className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div
                            ref={messagesContainerRef}
                            className="flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2"
                        >
                            {messages.length === 0 ? (
                                <div className="text-center text-muted mt-20 flex flex-col items-center">
                                    <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4 shadow-sm">
                                        <Send className="w-8 h-8 text-primary" />
                                    </div>
                                    <p className="text-lg font-medium">Chưa có tin nhắn nào</p>
                                    <p className="text-sm opacity-70">Gửi lời chào để bắt đầu cuộc trò chuyện!</p>
                                </div>
                            ) : (
                                messages.map((msg, index) => {
                                    const isMe = msg.sender.id === currentUser?.id;
                                    const showAvatar = !isMe && (index === 0 || messages[index - 1].sender.id !== msg.sender.id);
                                    const showTime = index === messages.length - 1 || 
                                        new Date(msg.createdAt).getTime() - new Date(messages[index + 1].createdAt).getTime() > 5 * 60 * 1000;

                                    return (
                                        <div key={msg.id} className={`flex gap-3 ${isMe ? 'justify-end' : 'justify-start items-end'}`}>
                                            {!isMe && (
                                                <div className="w-8 flex-shrink-0">
                                                    {showAvatar ? (
                                                        <img
                                                            src={msg.sender.avatar || `https://ui-avatars.com/api/?name=${msg.sender.fullName || msg.sender.username}&background=random`}
                                                            alt={msg.sender.fullName || msg.sender.username}
                                                            className="w-8 h-8 rounded-full bg-secondary object-cover cursor-pointer"
                                                            onClick={() => navigate(`/profile/${msg.sender.id}`)}
                                                        />
                                                    ) : (
                                                        <div className="w-8" />
                                                    )}
                                                </div>
                                            )}
                                            <div className="flex flex-col gap-1 max-w-[75%]">
                                                <div
                                                    className={`px-5 py-3 text-[15px] shadow-sm ${
                                                        isMe
                                                            ? 'bg-primary text-white rounded-2xl rounded-tr-sm'
                                                            : 'bg-surface border border-secondary text-text rounded-2xl rounded-tl-sm'
                                                    }`}
                                                >
                                                    {msg.content}
                                                </div>
                                                {showTime && (
                                                    <span className={`text-xs text-muted ${isMe ? 'text-right' : 'text-left'}`}>
                                                        {formatTime(msg.createdAt)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <form onSubmit={handleSend} className="p-2 sm:p-3 bg-surface border-t border-secondary">
                            <div className="flex items-center gap-2 bg-secondary/30 p-1.5 rounded-[20px] border border-secondary transition-all focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/50 focus-within:bg-secondary/50 hover:bg-secondary/50 shadow-inner">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    placeholder="Nhập tin nhắn..."
                                    className="flex-1 bg-transparent px-2 py-2 text-text text-sm focus:outline-none placeholder:text-muted/70"
                                    disabled={sending}
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    disabled={!messageInput.trim() || sending}
                                    className={`p-2 rounded-full transition-all duration-300 ${
                                        messageInput.trim() && !sending
                                            ? 'bg-primary text-white shadow-md hover:bg-primary/90 transform hover:scale-110 active:scale-95'
                                            : 'bg-transparent text-muted/30 cursor-not-allowed'
                                    }`}
                                >
                                    {sending ? (
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                    ) : (
                                        <Send className="w-5 h-5" />
                                    )}
                                </button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-muted p-8 text-center">
                        <div className="w-32 h-32 bg-secondary/50 rounded-full flex items-center justify-center mb-6 animate-pulse">
                            <Send className="w-16 h-16 text-muted" />
                        </div>
                        <h3 className="text-2xl font-bold mb-3 text-text">Chọn một cuộc trò chuyện</h3>
                        <p className="max-w-md text-lg">Chọn từ các cuộc trò chuyện hiện có hoặc bắt đầu một cuộc trò chuyện mới.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MessagesPage;
