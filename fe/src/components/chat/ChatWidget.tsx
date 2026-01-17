import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { messagesApi, usersApi, type Message, type Conversation, type User } from '../../services/api';
import { initSocket, getMessagesSocket } from '../../services/socket';
import { Send, MessageCircle, X, Minimize2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ChatWidget: React.FC = () => {
    const { user: currentUser } = useAuth();
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageInput, setMessageInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const widgetRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Initialize socket connection
    useEffect(() => {
        if (!currentUser) return;
        
        const token = localStorage.getItem('token');
        if (token) {
            initSocket(token);
            
            const messagesSocket = getMessagesSocket();
            if (messagesSocket) {
                messagesSocket.on('new-message', (message: Message) => {
                    setMessages(prev => {
                        if (prev.some(m => m.id === message.id)) {
                            return prev;
                        }
                        return [...prev, message];
                    });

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
        } catch (error) {
            console.error('Failed to fetch conversations:', error);
        }
    };

    useEffect(() => {
        if (isOpen && currentUser) {
            refreshConversations();
        }
    }, [isOpen, currentUser]);

    // Fetch messages when conversation is selected
    useEffect(() => {
        if (selectedConversation) {
            const fetchMessages = async () => {
                try {
                    const data = await messagesApi.getMessages(selectedConversation.user.id);
                    setMessages(data);
                    await messagesApi.markConversationAsRead(selectedConversation.user.id);
                    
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
        if (!isMinimized && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isMinimized]);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (widgetRef.current && !widgetRef.current.contains(event.target as Node)) {
                if (isOpen && !isMinimized) {
                    setIsMinimized(true);
                }
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen, isMinimized]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!messageInput.trim() || !selectedConversation || sending) return;

        const content = messageInput.trim();
        setMessageInput('');
        setSending(true);

        try {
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

            const messagesSocket = getMessagesSocket();
            if (messagesSocket && messagesSocket.connected) {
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
                const message = await messagesApi.create(selectedConversation.user.id, content);
                setMessages(prev => prev.filter(m => m.id !== tempMessage.id).concat([message]));
            }

            await refreshConversations();
            
            // Focus lại input sau khi gửi thành công
            setTimeout(() => {
                inputRef.current?.focus();
            }, 0);
        } catch (error) {
            console.error('Failed to send message:', error);
            setMessages(prev => prev.filter(m => m.id !== tempMessage.id));
            setMessageInput(content);
            // Focus lại input khi có lỗi
            setTimeout(() => {
                inputRef.current?.focus();
            }, 0);
        } finally {
            setSending(false);
        }
    };

    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    };

    const unreadCount = conversations.reduce((sum, conv) => sum + conv.unreadCount, 0);

    if (!currentUser) return null;

    return (
        <>
            {/* Floating Button */}
            {!isOpen && (
                <button
                    onClick={() => {
                        setIsOpen(true);
                        setIsMinimized(false);
                    }}
                    className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-200 flex items-center justify-center z-50"
                    title="Tin nhắn"
                >
                    <MessageCircle className="w-6 h-6" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full border-2 border-background flex items-center justify-center text-white text-xs font-bold">
                            {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                    )}
                </button>
            )}

            {/* Chat Widget */}
            {isOpen && (
                <div
                    ref={widgetRef}
                    className={`fixed bottom-6 right-6 z-50 flex flex-col bg-surface border border-secondary rounded-2xl shadow-2xl transition-all duration-300 ${
                        isMinimized ? 'w-80 h-16' : 'w-96 h-[600px]'
                    }`}
                >
                    {/* Header */}
                    <div className="p-3 border-b border-secondary flex items-center justify-between bg-surface/95">
                        <div className="flex items-center gap-2">
                            <MessageCircle className="w-5 h-5 text-primary" />
                            <h3 className="font-bold text-sm text-text">Tin nhắn</h3>
                            {unreadCount > 0 && !isMinimized && (
                                <span className="w-5 h-5 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => {
                                    setIsMinimized(!isMinimized);
                                    if (!isMinimized) {
                                        setSelectedConversation(null);
                                    }
                                }}
                                className="p-1.5 hover:bg-secondary rounded-full transition-colors text-muted hover:text-text"
                            >
                                <Minimize2 className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => {
                                    setIsOpen(false);
                                    setIsMinimized(false);
                                    setSelectedConversation(null);
                                }}
                                className="p-1.5 hover:bg-secondary rounded-full transition-colors text-muted hover:text-text"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {!isMinimized && (
                        <>
                            {!selectedConversation ? (
                                /* Conversations List */
                                <div className="flex-1 overflow-y-auto">
                                    {loading ? (
                                        <div className="flex justify-center items-center py-10">
                                            <Loader2 className="w-5 h-5 text-muted animate-spin" />
                                        </div>
                                    ) : conversations.length === 0 ? (
                                        <div className="text-center py-10 text-muted text-sm px-4">
                                            Chưa có cuộc trò chuyện nào
                                        </div>
                                    ) : (
                                        <div className="flex flex-col">
                                            {conversations.map((conversation) => {
                                                const partner = conversation.user;
                                                const avatar = partner.avatar || `https://ui-avatars.com/api/?name=${partner.fullName || partner.username}&background=random`;
                                                const name = partner.fullName || partner.username;

                                                return (
                                                    <div
                                                        key={partner.id}
                                                        onClick={() => setSelectedConversation(conversation)}
                                                        className="flex items-center gap-2 p-2 hover:bg-secondary/50 cursor-pointer transition-colors border-b border-secondary/10"
                                                    >
                                                        <div className="relative flex-shrink-0">
                                                            <img
                                                                src={avatar}
                                                                alt={name}
                                                                className="w-10 h-10 rounded-full bg-secondary object-cover"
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
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    <div className="p-2 border-t border-secondary">
                                        <button
                                            onClick={() => {
                                                navigate('/messages');
                                                setIsOpen(false);
                                            }}
                                            className="w-full text-center text-primary text-xs font-medium hover:underline"
                                        >
                                            Xem tất cả tin nhắn
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                /* Chat Window */
                                <>
                                    {/* Chat Header */}
                                    <div className="p-2 border-b border-secondary flex items-center justify-between bg-surface/95">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => setSelectedConversation(null)}
                                                className="p-1 hover:bg-secondary rounded-full transition-colors text-muted hover:text-text"
                                            >
                                                ←
                                            </button>
                                            <img
                                                src={selectedConversation.user.avatar || `https://ui-avatars.com/api/?name=${selectedConversation.user.fullName || selectedConversation.user.username}&background=random`}
                                                alt={selectedConversation.user.fullName || selectedConversation.user.username}
                                                className="w-8 h-8 rounded-full bg-secondary object-cover cursor-pointer"
                                                onClick={() => navigate(`/profile/${selectedConversation.user.id}`)}
                                            />
                                            <div>
                                                <h4 className="font-bold text-sm text-text">
                                                    {selectedConversation.user.fullName || selectedConversation.user.username}
                                                </h4>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Messages Area */}
                                    <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
                                        {messages.length === 0 ? (
                                            <div className="text-center text-muted mt-10 flex flex-col items-center text-sm">
                                                <p>Chưa có tin nhắn nào</p>
                                            </div>
                                        ) : (
                                            messages.map((msg) => {
                                                const isMe = msg.sender.id === currentUser?.id;
                                                return (
                                                    <div key={msg.id} className={`flex gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                                        <div
                                                            className={`max-w-[75%] px-3 py-2 text-sm shadow-sm ${
                                                                isMe
                                                                    ? 'bg-primary text-white rounded-2xl rounded-tr-sm'
                                                                    : 'bg-surface border border-secondary text-text rounded-2xl rounded-tl-sm'
                                                            }`}
                                                        >
                                                            {msg.content}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Input Area */}
                                    <form onSubmit={handleSend} className="p-2 bg-surface border-t border-secondary">
                                        <div className="flex items-center gap-2 bg-secondary/30 p-1.5 rounded-[20px] border border-secondary">
                                            <input
                                                ref={inputRef}
                                                type="text"
                                                value={messageInput}
                                                onChange={(e) => setMessageInput(e.target.value)}
                                                placeholder="Nhập tin nhắn..."
                                                className="flex-1 bg-transparent px-2 py-1.5 text-text text-sm focus:outline-none placeholder:text-muted/70"
                                                disabled={sending}
                                                autoFocus
                                            />
                                            <button
                                                type="submit"
                                                disabled={!messageInput.trim() || sending}
                                                className={`p-1.5 rounded-full transition-all ${
                                                    messageInput.trim() && !sending
                                                        ? 'bg-primary text-white hover:bg-primary/90'
                                                        : 'bg-transparent text-muted/30 cursor-not-allowed'
                                                }`}
                                            >
                                                {sending ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Send className="w-4 h-4" />
                                                )}
                                            </button>
                                        </div>
                                    </form>
                                </>
                            )}
                        </>
                    )}
                </div>
            )}
        </>
    );
};

export default ChatWidget;

