import React, { useState, useEffect } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useNavigate } from 'react-router-dom';

interface CommentSectionProps {
    postId: string;
}

const CommentSection: React.FC<CommentSectionProps> = ({ postId }) => {
    const { getPostComments, addComment, deleteComment, fetchComments, currentUser, posts } = useStore();
    const navigate = useNavigate();
    const [inputValue, setInputValue] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [commentsLoading, setCommentsLoading] = useState(false);

    // Get comments from state first, then from post if available
    const stateComments = getPostComments(postId);
    const post = posts.find(p => p.id === postId);
    const postComments = post?.comments || [];
    
    // Combine comments from both sources, avoiding duplicates
    const allComments = [...stateComments];
    if (postComments.length > 0) {
        const existingIds = new Set(stateComments.map(c => c.id));
        postComments.forEach((c: any) => {
            if (!existingIds.has(c.id)) {
                allComments.push({
                    id: c.id,
                    postId: postId,
                    author: c.author,
                    content: c.content,
                    created_at: c.createdAt || c.created_at || new Date().toISOString(),
                    createdAt: c.createdAt,
                });
            }
        });
    }
    
    // Sort by creation date
    const comments = allComments.sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return dateA - dateB;
    });

    useEffect(() => {
        const loadComments = async () => {
            if (!postId) return;
            setCommentsLoading(true);
            try {
                await fetchComments(postId);
            } catch (error) {
                console.error('Failed to fetch comments:', error);
            } finally {
                setCommentsLoading(false);
            }
        };
        
        loadComments();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [postId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim() || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await addComment(postId, inputValue);
            setInputValue('');
            // Refresh comments to ensure we have the latest data
            await fetchComments(postId);
        } catch (error) {
            console.error('Failed to add comment:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (commentId: string) => {
        if (isDeleting === commentId) return;
        if (!window.confirm('Bạn có chắc chắn muốn xóa comment này?')) return;

        setIsDeleting(commentId);
        try {
            await deleteComment(commentId);
            // State is already updated in StoreContext, no need to refetch
        } catch (error) {
            console.error('Failed to delete comment:', error);
        } finally {
            setIsDeleting(null);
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

    return (
        <div className="px-4 pb-4 pt-0 bg-surface/50">
            <div className="h-px bg-secondary mb-4" />

            {/* List */}
            <div className="flex flex-col gap-4 mb-4">
                {commentsLoading ? (
                    <div className="flex justify-center py-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                    </div>
                ) : comments.length === 0 ? (
                    <p className="text-center text-muted text-sm py-2">Chưa có comment nào. Hãy là người đầu tiên!</p>
                ) : (
                    comments.map(comment => {
                        const isCommentAuthor = currentUser && comment.author.id === currentUser.id;
                        const authorName = comment.author.fullName || comment.author.username;
                        const authorAvatar = comment.author.avatar || `https://ui-avatars.com/api/?name=${authorName}&background=random`;
                        
                        return (
                            <div key={comment.id} className="flex gap-3 text-sm">
                                <img
                                    src={authorAvatar}
                                    alt={authorName}
                                    className="w-8 h-8 rounded-full bg-secondary flex-shrink-0 object-cover cursor-pointer hover:opacity-80 transition-opacity"
                                    onClick={() => navigate(`/profile/${comment.author.id}`)}
                                />
                                <div className="flex-1">
                                    <div className="bg-secondary/50 rounded-2xl px-4 py-2 inline-block">
                                        <span 
                                            className="font-bold text-text mr-2 hover:underline cursor-pointer"
                                            onClick={() => navigate(`/profile/${comment.author.id}`)}
                                        >
                                            {authorName}
                                        </span>
                                        <span className="text-text/90">{comment.content}</span>
                                    </div>
                                    <div className="ml-2 mt-1 flex gap-4 text-xs text-muted items-center">
                                        <span>{formatDate(comment.created_at)}</span>
                                        {isCommentAuthor && (
                                            <button 
                                                onClick={() => handleDelete(comment.id)}
                                                disabled={isDeleting === comment.id}
                                                className="hover:text-red-500 flex items-center gap-1 disabled:opacity-50"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                                Xóa
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Input */}
            {currentUser && (
                <form onSubmit={handleSubmit} className="flex gap-3 items-center">
                    <img
                        src={currentUser.avatar || `https://ui-avatars.com/api/?name=${currentUser.fullName || currentUser.username}&background=random`}
                        alt="Me"
                        className="w-8 h-8 rounded-full bg-secondary object-cover"
                    />
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            placeholder="Viết comment..."
                            disabled={isSubmitting}
                            className="w-full bg-secondary rounded-full py-2 pl-4 pr-10 text-text placeholder-muted focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                        />
                        <button
                            type="submit"
                            disabled={!inputValue.trim() || isSubmitting}
                            className="absolute right-2 top-1.5 p-1 text-primary hover:text-blue-500 disabled:opacity-50"
                        >
                            <Send className="w-4 h-4" />
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default CommentSection;
